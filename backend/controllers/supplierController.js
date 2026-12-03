const Supplier = require('../models/Supplier')

const clusterFilter = (req) =>
  req.user.role === 'super_admin' ? {} : { clusterId: req.user.clusterId }

exports.getSuppliers = async (req, res, next) => {
  try {
    const suppliers = await Supplier.find({ ...clusterFilter(req), isActive: true })
    res.json({ success: true, data: suppliers })
  } catch (err) { next(err) }
}

exports.createSupplier = async (req, res, next) => {
  try {
    const clusterId = req.user.role === 'super_admin' ? req.body.clusterId : req.user.clusterId
    const supplier = await Supplier.create({ ...req.body, clusterId })
    res.status(201).json({ success: true, data: supplier })
  } catch (err) { next(err) }
}

exports.updateSupplier = async (req, res, next) => {
  try {
    const supplier = await Supplier.findByIdAndUpdate(req.params.id, req.body, { new: true })
    if (!supplier) return res.status(404).json({ success: false, message: 'Supplier not found' })
    res.json({ success: true, data: supplier })
  } catch (err) { next(err) }
}

exports.deleteSupplier = async (req, res, next) => {
  try {
    await Supplier.findByIdAndUpdate(req.params.id, { isActive: false })
    res.json({ success: true, message: 'Supplier deactivated' })
  } catch (err) { next(err) }
}
