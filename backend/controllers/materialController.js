const Material = require('../models/Material')

const clusterFilter = (req) =>
  req.user.role === 'super_admin' ? {} : { clusterId: req.user.clusterId }

exports.getMaterials = async (req, res, next) => {
  try {
    const filter = { ...clusterFilter(req), isActive: true }
    if (req.query.lowStock === 'true') {
      filter.$expr = { $lte: ['$currentStock', '$minimumStock'] }
    }
    const materials = await Material.find(filter).populate('supplierId', 'name code')
    res.json({ success: true, data: materials })
  } catch (err) { next(err) }
}

exports.getMaterial = async (req, res, next) => {
  try {
    const material = await Material.findById(req.params.id)
    if (!material) return res.status(404).json({ success: false, message: 'Material not found' })
    res.json({ success: true, data: material })
  } catch (err) { next(err) }
}

exports.createMaterial = async (req, res, next) => {
  try {
    const clusterId = req.user.role === 'super_admin' ? req.body.clusterId : req.user.clusterId
    const material = await Material.create({ ...req.body, clusterId })
    res.status(201).json({ success: true, data: material })
  } catch (err) { next(err) }
}

exports.updateMaterial = async (req, res, next) => {
  try {
    const material = await Material.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true })
    if (!material) return res.status(404).json({ success: false, message: 'Material not found' })
    res.json({ success: true, data: material })
  } catch (err) { next(err) }
}
