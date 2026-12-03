const QualityInspection = require('../models/QualityInspection')
const ProductionTask = require('../models/ProductionTask')

const clusterFilter = (req) =>
  req.user.role === 'super_admin' ? {} : { clusterId: req.user.clusterId }

exports.getInspections = async (req, res, next) => {
  try {
    const filter = clusterFilter(req)
    if (req.query.status) filter.status = req.query.status
    if (req.query.taskId) filter.taskId = req.query.taskId
    const inspections = await QualityInspection.find(filter)
      .populate('artisanId', 'name artisanCode')
      .populate('productId', 'name code')
      .populate('inspectorId', 'name')
      .sort({ createdAt: -1 })
    res.json({ success: true, data: inspections })
  } catch (err) { next(err) }
}

exports.createInspection = async (req, res, next) => {
  try {
    const clusterId = req.user.role === 'super_admin' ? req.body.clusterId : req.user.clusterId
    const inspection = await QualityInspection.create({
      ...req.body, clusterId, inspectorId: req.user._id,
    })
    // Update task status
    if (req.body.taskId) {
      const status = inspection.status === 'approved' ? 'approved' : 'quality_check'
      await ProductionTask.findByIdAndUpdate(req.body.taskId, {
        status,
        rejectedQuantity: inspection.rejectedQuantity,
      })
    }
    res.status(201).json({ success: true, data: inspection })
  } catch (err) { next(err) }
}

exports.updateInspection = async (req, res, next) => {
  try {
    const inspection = await QualityInspection.findByIdAndUpdate(req.params.id, req.body, { new: true })
    if (!inspection) return res.status(404).json({ success: false, message: 'Inspection not found' })
    res.json({ success: true, data: inspection })
  } catch (err) { next(err) }
}
