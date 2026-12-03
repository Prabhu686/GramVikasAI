const PurchaseOrder = require('../models/PurchaseOrder')
const Material = require('../models/Material')
const InventoryTransaction = require('../models/InventoryTransaction')

const clusterFilter = (req) =>
  req.user.role === 'super_admin' ? {} : { clusterId: req.user.clusterId }

exports.getPurchaseOrders = async (req, res, next) => {
  try {
    const filter = clusterFilter(req)
    if (req.query.status) filter.status = req.query.status
    const pos = await PurchaseOrder.find(filter)
      .populate('supplierId', 'name code')
      .populate('requestedBy', 'name')
      .sort({ createdAt: -1 })
    res.json({ success: true, data: pos })
  } catch (err) { next(err) }
}

exports.createPurchaseOrder = async (req, res, next) => {
  try {
    const clusterId = req.user.role === 'super_admin' ? req.body.clusterId : req.user.clusterId
    const po = await PurchaseOrder.create({ ...req.body, clusterId, requestedBy: req.user._id })
    res.status(201).json({ success: true, data: po })
  } catch (err) { next(err) }
}

exports.approvePurchaseOrder = async (req, res, next) => {
  try {
    const po = await PurchaseOrder.findById(req.params.id)
    if (!po) return res.status(404).json({ success: false, message: 'PO not found' })
    po.status = 'approved'
    po.approvedBy = req.user._id
    await po.save()
    res.json({ success: true, data: po })
  } catch (err) { next(err) }
}

exports.receiveGoods = async (req, res, next) => {
  try {
    const po = await PurchaseOrder.findById(req.params.id)
    if (!po) return res.status(404).json({ success: false, message: 'PO not found' })

    const { receivedItems } = req.body
    let allReceived = true

    for (const item of receivedItems) {
      const poItem = po.items.find(i => i.materialId.toString() === item.materialId)
      if (poItem) {
        poItem.receivedQty = (poItem.receivedQty || 0) + item.quantity
        if (poItem.receivedQty < poItem.quantity) allReceived = false

        // Update stock
        const material = await Material.findById(item.materialId)
        if (material) {
          material.currentStock += item.quantity
          await material.save()
          await InventoryTransaction.create({
            materialId: item.materialId,
            clusterId: po.clusterId,
            type: 'stock_in',
            quantity: item.quantity,
            balanceAfter: material.currentStock,
            unitPrice: poItem.unitPrice,
            totalValue: item.quantity * poItem.unitPrice,
            reference: po.poNumber,
            referenceId: po._id,
            createdBy: req.user._id,
          })
        }
      }
    }

    po.status = allReceived ? 'received' : 'partial'
    po.receivedDate = new Date()
    await po.save()
    res.json({ success: true, data: po })
  } catch (err) { next(err) }
}
