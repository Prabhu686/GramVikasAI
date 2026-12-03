const BillOfMaterials = require('../models/BillOfMaterials')
const Material = require('../models/Material')

exports.getBOM = async (req, res, next) => {
  try {
    const bom = await BillOfMaterials.findOne({ productId: req.params.productId })
      .populate('materials.materialId', 'name code unit currentStock unitPrice')
    if (!bom) return res.status(404).json({ success: false, message: 'BOM not found' })
    res.json({ success: true, data: bom })
  } catch (err) { next(err) }
}

exports.createOrUpdateBOM = async (req, res, next) => {
  try {
    const clusterId = req.user.role === 'super_admin' ? req.body.clusterId : req.user.clusterId
    const { productId, materials, laborHoursPerUnit, notes } = req.body

    const bom = await BillOfMaterials.findOneAndUpdate(
      { productId },
      { productId, clusterId, materials, laborHoursPerUnit, notes, createdBy: req.user._id },
      { upsert: true, new: true, runValidators: true }
    )
    res.json({ success: true, data: bom })
  } catch (err) { next(err) }
}

exports.calculateRequirements = async (req, res, next) => {
  try {
    const { productId, quantity } = req.body
    const bom = await BillOfMaterials.findOne({ productId })
      .populate('materials.materialId', 'name code unit currentStock unitPrice')

    if (!bom) return res.status(404).json({ success: false, message: 'BOM not found for this product' })

    const requirements = bom.materials.map(item => {
      const required = quantity * item.quantityPerUnit * (1 + item.wastagePercent / 100)
      const available = item.materialId?.currentStock || 0
      const shortage = Math.max(0, required - available)
      return {
        material: item.materialId,
        quantityPerUnit: item.quantityPerUnit,
        wastagePercent: item.wastagePercent,
        required: parseFloat(required.toFixed(3)),
        available,
        shortage: parseFloat(shortage.toFixed(3)),
        sufficient: shortage === 0,
        estimatedCost: required * (item.materialId?.unitPrice || 0),
      }
    })

    const totalCost = requirements.reduce((s, r) => s + r.estimatedCost, 0)
    const hasShortage = requirements.some(r => !r.sufficient)

    res.json({ success: true, data: { requirements, totalCost, hasShortage, quantity } })
  } catch (err) { next(err) }
}
