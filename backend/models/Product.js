const mongoose = require('mongoose')

const productSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  code: { type: String, unique: true },
  clusterId: { type: mongoose.Schema.Types.ObjectId, ref: 'Cluster', required: true },
  category: { type: String, required: true },
  description: String,
  unitPrice: { type: Number, required: true, min: 0 },
  unit: { type: String, default: 'piece' },
  images: [String],
  isActive: { type: Boolean, default: true },
  minOrderQty: { type: Number, default: 1 },
  leadTimeDays: { type: Number, default: 7 },
  tags: [String],
}, { timestamps: true })

productSchema.pre('save', async function (next) {
  if (!this.code) {
    const count = await mongoose.model('Product').countDocuments()
    this.code = `PRD-${String(count + 1).padStart(4, '0')}`
  }
  next()
})

productSchema.index({ clusterId: 1, isActive: 1 })
productSchema.index({ category: 1 })

module.exports = mongoose.model('Product', productSchema)
