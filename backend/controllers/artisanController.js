const Artisan = require('../models/Artisan')
const User = require('../models/User')

const clusterFilter = (req) =>
  req.user.role === 'super_admin' ? {} : { clusterId: req.user.clusterId }

exports.getArtisans = async (req, res, next) => {
  try {
    const filter = { ...clusterFilter(req), isActive: true }
    if (req.query.skill) filter.skills = req.query.skill
    const artisans = await Artisan.find(filter).populate('clusterId', 'name code')
    res.json({ success: true, data: artisans })
  } catch (err) { next(err) }
}

exports.getArtisan = async (req, res, next) => {
  try {
    const artisan = await Artisan.findById(req.params.id).populate('clusterId', 'name code').populate('userId', 'name email')
    if (!artisan) return res.status(404).json({ success: false, message: 'Artisan not found' })
    res.json({ success: true, data: artisan })
  } catch (err) { next(err) }
}

exports.createArtisan = async (req, res, next) => {
  try {
    const clusterId = req.user.role === 'super_admin' ? req.body.clusterId : req.user.clusterId
    const artisan = await Artisan.create({ ...req.body, clusterId })

    // Create user account for artisan
    if (req.body.email && req.body.password) {
      const user = await User.create({
        name: artisan.name,
        email: req.body.email,
        password: req.body.password,
        role: 'artisan',
        phone: artisan.phone,
        clusterId,
        artisanId: artisan._id,
      })
      artisan.userId = user._id
      await artisan.save()
    }

    res.status(201).json({ success: true, data: artisan })
  } catch (err) { next(err) }
}

exports.updateArtisan = async (req, res, next) => {
  try {
    const artisan = await Artisan.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true })
    if (!artisan) return res.status(404).json({ success: false, message: 'Artisan not found' })
    res.json({ success: true, data: artisan })
  } catch (err) { next(err) }
}

exports.deactivateArtisan = async (req, res, next) => {
  try {
    await Artisan.findByIdAndUpdate(req.params.id, { isActive: false })
    res.json({ success: true, message: 'Artisan deactivated' })
  } catch (err) { next(err) }
}
