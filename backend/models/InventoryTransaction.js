const mongoose = require('mongoose')

const inventoryTransactionSchema = new mongoose.Schema({
  materialId: { type: mongoose.Schema.Types.ObjectId, ref: 'Material', required: true },
  clusterId: { type: mongoose.Schema.Types.ObjectId, ref: 'Cluster', required: true },
  type: { type: String, enum: ['stock_in', 'stock_out', 'adjustment', 'consumption', 'return'], required: true },
  quantity: { type: Number, required: true },
  balanceAfter: { type: Number, required: true },
  unitPrice: Number,
  totalValue: Number,
  reference: String,
  referenceId: mongoose.Schema.Types.ObjectId,
  notes: String,
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true })

inventoryTransactionSchema.index({ materialId: 1, createdAt: -1 })
inventoryTransactionSchema.index({ clusterId: 1, type: 1 })

module.exports = mongoose.model('InventoryTransaction', inventoryTransactionSchema)
