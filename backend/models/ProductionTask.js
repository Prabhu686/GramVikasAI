const mongoose = require('mongoose')

const productionTaskSchema = new mongoose.Schema({
  planId: { type: mongoose.Schema.Types.ObjectId, ref: 'ProductionPlan', required: true },
  clusterId: { type: mongoose.Schema.Types.ObjectId, ref: 'Cluster', required: true },
  artisanId: { type: mongoose.Schema.Types.ObjectId, ref: 'Artisan', required: true },
  productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
  assignedQuantity: { type: Number, required: true, min: 1 },
  completedQuantity: { type: Number, default: 0 },
  rejectedQuantity: { type: Number, default: 0 },
  startDate: Date,
  deadline: Date,
  status: {
    type: String,
    enum: ['assigned', 'in_progress', 'completed', 'quality_check', 'approved', 'rejected'],
    default: 'assigned',
  },
  wageRate: { type: Number, default: 0 },
  wageType: { type: String, enum: ['daily', 'piece_rate', 'custom'], default: 'piece_rate' },
  notes: String,
  assignedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true })

productionTaskSchema.index({ planId: 1 })
productionTaskSchema.index({ artisanId: 1, status: 1 })
productionTaskSchema.index({ clusterId: 1 })

module.exports = mongoose.model('ProductionTask', productionTaskSchema)
