const mongoose = require('mongoose')

const materialSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  code: { type: String, unique: true },
  clusterId: { type: mongoose.Schema.Types.ObjectId, ref: 'Cluster', required: true },
  category: { type: String, required: true },
  unit: { type: String, required: true },
  unitPrice: { type: Number, required: true, min: 0 },
  currentStock: { type: Number, default: 0, min: 0 },
  minimumStock: { type: Number, default: 10 },
  description: String,
  supplierId: { type: mongoose.Schema.Types.ObjectId, ref: 'Supplier' },
  isActive: { type: Boolean, default: true },
}, { timestamps: true })

materialSchema.pre('save', async function (next) {
  if (!this.code) {
    const count = await mongoose.model('Material').countDocuments()
    this.code = `MAT-${String(count + 1).padStart(4, '0')}`
  }
  next()
})

materialSchema.virtual('isLowStock').get(function () {
  return this.currentStock <= this.minimumStock
})

materialSchema.index({ clusterId: 1 })
materialSchema.index({ code: 1 })

module.exports = mongoose.model('Material', materialSchema)
