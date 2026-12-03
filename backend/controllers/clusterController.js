const Cluster = require('../models/Cluster')
const User = require('../models/User')

exports.getClusters = async (req, res, next) => {
  try {
    const filter = req.user.role === 'super_admin' ? {} : { _id: req.user.clusterId }
    const clusters = await Cluster.find(filter).populate('managerId', 'name email')
    res.json({ success: true, data: clusters })
  } catch (err) { next(err) }
}

exports.getCluster = async (req, res, next) => {
  try {
    const cluster = await Cluster.findById(req.params.id).populate('managerId', 'name email')
    if (!cluster) return res.status(404).json({ success: false, message: 'Cluster not found' })
    res.json({ success: true, data: cluster })
  } catch (err) { next(err) }
}

exports.createCluster = async (req, res, next) => {
  try {
    const cluster = await Cluster.create(req.body)
    res.status(201).json({ success: true, data: cluster })
  } catch (err) { next(err) }
}

exports.updateCluster = async (req, res, next) => {
  try {
    const cluster = await Cluster.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true })
    if (!cluster) return res.status(404).json({ success: false, message: 'Cluster not found' })
    res.json({ success: true, data: cluster })
  } catch (err) { next(err) }
}

exports.deleteCluster = async (req, res, next) => {
  try {
    await Cluster.findByIdAndUpdate(req.params.id, { isActive: false })
    res.json({ success: true, message: 'Cluster deactivated' })
  } catch (err) { next(err) }
}
