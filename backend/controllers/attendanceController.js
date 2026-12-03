const Attendance = require('../models/Attendance')
const Artisan = require('../models/Artisan')

const clusterFilter = (req) =>
  req.user.role === 'super_admin' ? {} : { clusterId: req.user.clusterId }

// Parse 'YYYY-MM-DD' as a LOCAL date (avoids UTC-midnight drift)
const parseLocalDate = (d) => {
  if (d instanceof Date) return d
  const m = String(d).match(/^(\d{4})-(\d{2})-(\d{2})/)
  if (m) return new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]))
  return new Date(d)
}

exports.getAttendance = async (req, res, next) => {
  try {
    const filter = clusterFilter(req)
    // Artisans may only ever see their own attendance
    if (req.user.role === 'artisan') {
      if (!req.user.artisanId) return res.json({ success: true, data: [] })
      filter.artisanId = req.user.artisanId
    } else if (req.query.artisanId) {
      filter.artisanId = req.query.artisanId
    }
    if (req.query.date) {
      // Match the whole local day, not an exact timestamp
      const d = parseLocalDate(req.query.date)
      const start = new Date(d.getFullYear(), d.getMonth(), d.getDate())
      const end = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1)
      filter.date = { $gte: start, $lt: end }
    } else if (req.query.month && req.query.year) {
      const start = new Date(req.query.year, req.query.month - 1, 1)
      const end = new Date(req.query.year, req.query.month, 0, 23, 59, 59)
      filter.date = { $gte: start, $lte: end }
    } else {
      // Default to the last 30 days to keep payloads bounded
      const since = new Date()
      since.setDate(since.getDate() - 30)
      filter.date = { $gte: since }
    }
    const records = await Attendance.find(filter)
      .populate('artisanId', 'name artisanCode')
      .sort({ date: -1 })
    res.json({ success: true, data: records })
  } catch (err) { next(err) }
}

exports.markAttendance = async (req, res, next) => {
  try {
    const clusterId = req.user.role === 'super_admin' ? req.body.clusterId : req.user.clusterId
    const { artisanId, date, status, checkIn, checkOut, notes } = req.body

    const existing = await Attendance.findOne({ artisanId, date: parseLocalDate(date) })
    if (existing) {
      Object.assign(existing, { status, checkIn, checkOut, notes, markedBy: req.user._id })
      await existing.save()
      return res.json({ success: true, data: existing })
    }

    const record = await Attendance.create({
      artisanId, clusterId, date: parseLocalDate(date), status, checkIn, checkOut, notes,
      markedBy: req.user._id,
    })
    res.status(201).json({ success: true, data: record })
  } catch (err) { next(err) }
}

exports.bulkMarkAttendance = async (req, res, next) => {
  try {
    const clusterId = req.user.role === 'super_admin' ? (req.body.clusterId || undefined) : req.user.clusterId
    const { date, records } = req.body
    const localDate = parseLocalDate(date)
    const ops = records.map(r => ({
      updateOne: {
        filter: { artisanId: r.artisanId, date: localDate },
        update: { $set: { ...r, clusterId, date: localDate, markedBy: req.user._id } },
        upsert: true,
      },
    }))
    await Attendance.bulkWrite(ops)
    res.json({ success: true, message: `Attendance marked for ${records.length} artisans` })
  } catch (err) { next(err) }
}

exports.getMonthlyReport = async (req, res, next) => {
  try {
    const { month, year } = req.query
    const clusterId = req.user.clusterId
    const start = new Date(year, month - 1, 1)
    const end = new Date(year, month, 0)

    const artisans = await Artisan.find({ clusterId, isActive: true })
    const attendance = await Attendance.find({ clusterId, date: { $gte: start, $lte: end } })

    const report = artisans.map(a => {
      const records = attendance.filter(r => r.artisanId.toString() === a._id.toString())
      return {
        artisan: { _id: a._id, name: a.name, artisanCode: a.artisanCode },
        present: records.filter(r => r.status === 'present').length,
        absent: records.filter(r => r.status === 'absent').length,
        leave: records.filter(r => r.status === 'leave').length,
        halfDay: records.filter(r => r.status === 'half_day').length,
        total: records.length,
      }
    })
    res.json({ success: true, data: report })
  } catch (err) { next(err) }
}
