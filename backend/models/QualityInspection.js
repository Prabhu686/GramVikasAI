const mongoose = require('mongoose')

const qualityInspectionSchema = new mongoose.Schema({
  taskId: { type: mongoose.Schema.Types.ObjectId, ref: 'ProductionTask' },
  planId: { type: mongoose.Schema.Types.ObjectId, ref: 'ProductionPlan' },
  clusterId: { type: mongoose.Schema.Types.ObjectId, ref: 'Cluster', required: true },
  artisanId: { type: mongoose.Schema.Types.ObjectId, ref: 'Artisan' },
  productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product' },
  inspectedQuantity: { type: Number, required: true },
  approvedQuantity: { type: Number, default: 0 },
  rejectedQuantity: { type: Number, default: 0 },
  reworkQuantity: { type: Number, default: 0 },
  defects: [{ category: String, count: Number, description: String }],
  images: [String],
  status: { type: String, enum: ['pending', 'approved', 'rejected', 'rework'], default: 'pending' },
  aiScore: Number,
  aiDefects: [String],
  inspectorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  notes: String,
}, { timestamps: true })

qualityInspectionSchema.index({ clusterId: 1, status: 1 })
qualityInspectionSchema.index({ taskId: 1 })

module.exports = mongoose.model('QualityInspection', qualityInspectionSchema)
