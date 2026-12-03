const User = require('../models/User')

exports.getUsers = async (req, res, next) => {
  try {
    const filter = {}
    // Cluster managers may only list customers (global - customers are not
    // cluster-scoped, and managers need them for order creation)
    if (req.user.role === 'cluster_manager') {
      filter.role = req.query.role || 'customer'
    }
    if (req.query.role) filter.role = req.query.role
    if (req.query.clusterId) filter.clusterId = req.query.clusterId
    const users = await User.find(filter).select('-password').populate('clusterId', 'name code')
    res.json({ success: true, data: users })
  } catch (err) { next(err) }
}

exports.createUser = async (req, res, next) => {
  try {
    const user = await User.create(req.body)
    res.status(201).json({ success: true, data: { ...user.toObject(), password: undefined } })
  } catch (err) { next(err) }
}

exports.updateUser = async (req, res, next) => {
  try {
    const { password, ...updates } = req.body
    const user = await User.findByIdAndUpdate(req.params.id, updates, { new: true }).select('-password')
    if (!user) return res.status(404).json({ success: false, message: 'User not found' })
    res.json({ success: true, data: user })
  } catch (err) { next(err) }
}

exports.toggleUser = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id)
    if (!user) return res.status(404).json({ success: false, message: 'User not found' })
    user.isActive = !user.isActive
    await user.save()
    res.json({ success: true, data: { isActive: user.isActive } })
  } catch (err) { next(err) }
}
