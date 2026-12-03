const Material = require('../models/Material')
const InventoryTransaction = require('../models/InventoryTransaction')

const clusterFilter = (req) =>
  req.user.role === 'super_admin' ? {} : { clusterId: req.user.clusterId }

exports.getTransactions = async (req, res, next) => {
  try {
    const filter = clusterFilter(req)
    if (req.query.materialId) filter.materialId = req.query.materialId
    if (req.query.type) filter.type = req.query.type
    const txns = await InventoryTransaction.find(filter)
      .populate('materialId', 'name code unit')
      .sort({ createdAt: -1 })
      .limit(100)
    res.json({ success: true, data: txns })
  } catch (err) { next(err) }
}

exports.stockIn = async (req, res, next) => {
  try {
    const { materialId, quantity, unitPrice, reference, notes } = req.body
    const clusterId = req.user.role === 'super_admin' ? req.body.clusterId : req.user.clusterId

    const material = await Material.findById(materialId)
    if (!material) return res.status(404).json({ success: false, message: 'Material not found' })

    material.currentStock += Number(quantity)
    await material.save()

    const txn = await InventoryTransaction.create({
      materialId, clusterId, type: 'stock_in', quantity,
      balanceAfter: material.currentStock, unitPrice,
      totalValue: quantity * (unitPrice || material.unitPrice),
      reference, notes, createdBy: req.user._id,
    })
    res.status(201).json({ success: true, data: txn })
  } catch (err) { next(err) }
}

exports.stockOut = async (req, res, next) => {
  try {
    const { materialId, quantity, reference, notes } = req.body
    const clusterId = req.user.role === 'super_admin' ? req.body.clusterId : req.user.clusterId

    const material = await Material.findById(materialId)
    if (!material) return res.status(404).json({ success: false, message: 'Material not found' })
    if (material.currentStock < quantity) {
      return res.status(400).json({ success: false, message: `Insufficient stock. Available: ${material.currentStock} ${material.unit}` })
    }

    material.currentStock -= Number(quantity)
    await material.save()

    const txn = await InventoryTransaction.create({
      materialId, clusterId, type: 'stock_out', quantity: -quantity,
      balanceAfter: material.currentStock, reference, notes, createdBy: req.user._id,
    })
    res.status(201).json({ success: true, data: txn })
  } catch (err) { next(err) }
}

exports.adjust = async (req, res, next) => {
  try {
    const { materialId, newQuantity, notes } = req.body
    const clusterId = req.user.role === 'super_admin' ? req.body.clusterId : req.user.clusterId

    const material = await Material.findById(materialId)
    if (!material) return res.status(404).json({ success: false, message: 'Material not found' })

    const diff = newQuantity - material.currentStock
    material.currentStock = newQuantity
    await material.save()

    await InventoryTransaction.create({
      materialId, clusterId, type: 'adjustment', quantity: diff,
      balanceAfter: material.currentStock, notes, createdBy: req.user._id,
    })
    res.json({ success: true, data: material })
  } catch (err) { next(err) }
}
