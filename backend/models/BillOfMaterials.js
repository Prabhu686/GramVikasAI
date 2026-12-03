const mongoose = require('mongoose')

const bomItemSchema = new mongoose.Schema({
  materialId: { type: mongoose.Schema.Types.ObjectId, ref: 'Material', required: true },
  materialName: String,
  quantityPerUnit: { type: Number, required: true, min: 0.001 },
  unit: String,
  wastagePercent: { type: Number, default: 0, min: 0, max: 100 },
}, { _id: false })

const bomSchema = new mongoose.Schema({
  productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true, unique: true },
  clusterId: { type: mongoose.Schema.Types.ObjectId, ref: 'Cluster', required: true },
  materials: [bomItemSchema],
  laborHoursPerUnit: { type: Number, default: 0 },
  notes: String,
  version: { type: Number, default: 1 },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true })

bomSchema.index({ productId: 1 })
bomSchema.index({ clusterId: 1 })

module.exports = mongoose.model('BillOfMaterials', bomSchema)
