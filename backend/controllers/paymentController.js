const Payment = require('../models/Payment')
const ProductionTask = require('../models/ProductionTask')
const Artisan = require('../models/Artisan')
const Attendance = require('../models/Attendance')

const clusterFilter = (req) =>
  req.user.role === 'super_admin' ? {} : { clusterId: req.user.clusterId }

exports.getPayments = async (req, res, next) => {
  try {
    const filter = clusterFilter(req)
    // Artisans may only ever see their own payments
    if (req.user.role === 'artisan') {
      if (!req.user.artisanId) return res.json({ success: true, data: [] })
      filter.artisanId = req.user.artisanId
    } else if (req.query.artisanId) {
      filter.artisanId = req.query.artisanId
    }
    if (req.query.status) filter.status = req.query.status
    const payments = await Payment.find(filter)
      .populate('artisanId', 'name artisanCode')
      .sort({ createdAt: -1 })
    res.json({ success: true, data: payments })
  } catch (err) { next(err) }
}

exports.calculateWages = async (req, res, next) => {
  try {
    const { artisanId, month, year } = req.body
    const clusterId = req.user.role === 'super_admin' ? req.body.clusterId : req.user.clusterId

    const artisan = await Artisan.findById(artisanId)
    if (!artisan) return res.status(404).json({ success: false, message: 'Artisan not found' })

    const start = new Date(year, month - 1, 1)
    const end = new Date(year, month, 0)

    // Get completed tasks for the period
    const tasks = await ProductionTask.find({
      artisanId,
      status: { $in: ['completed', 'approved'] },
      updatedAt: { $gte: start, $lte: end },
    })

    // Get attendance for daily wage calculation
    const attendance = await Attendance.find({
      artisanId,
      date: { $gte: start, $lte: end },
      status: { $in: ['present', 'half_day'] },
    })

    let totalEarned = 0
    const taskBreakdown = []

    if (artisan.wageType === 'piece_rate') {
      tasks.forEach(t => {
        const amount = t.completedQuantity * (t.wageRate || artisan.dailyWage)
        totalEarned += amount
        taskBreakdown.push({ taskId: t._id, quantity: t.completedQuantity, rate: t.wageRate, amount })
      })
    } else {
      const presentDays = attendance.reduce((s, a) => s + (a.status === 'half_day' ? 0.5 : 1), 0)
      totalEarned = presentDays * artisan.dailyWage
    }

    const netPayable = totalEarned
    res.json({ success: true, data: { artisan, totalEarned, netPayable, taskBreakdown, attendanceDays: attendance.length } })
  } catch (err) { next(err) }
}

exports.createPayment = async (req, res, next) => {
  try {
    const clusterId = req.user.role === 'super_admin' ? req.body.clusterId : req.user.clusterId
    const payment = await Payment.create({ ...req.body, clusterId, processedBy: req.user._id })
    res.status(201).json({ success: true, data: payment })
  } catch (err) { next(err) }
}

exports.updatePayment = async (req, res, next) => {
  try {
    const payment = await Payment.findByIdAndUpdate(req.params.id, req.body, { new: true })
    if (!payment) return res.status(404).json({ success: false, message: 'Payment not found' })
    res.json({ success: true, data: payment })
  } catch (err) { next(err) }
}
