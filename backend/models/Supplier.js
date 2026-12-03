const mongoose = require('mongoose')

const supplierSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  code: { type: String, unique: true },
  clusterId: { type: mongoose.Schema.Types.ObjectId, ref: 'Cluster', required: true },
  contactPerson: String,
  phone: String,
  email: String,
  address: String,
  materialCategories: [String],
  rating: { type: Number, min: 1, max: 5, default: 3 },
  isActive: { type: Boolean, default: true },
  bankAccount: String,
  gstNumber: String,
  notes: String,
}, { timestamps: true })

supplierSchema.pre('save', async function (next) {
  if (!this.code) {
    const count = await mongoose.model('Supplier').countDocuments()
    this.code = `SUP-${String(count + 1).padStart(4, '0')}`
  }
  next()
})

supplierSchema.index({ clusterId: 1 })

module.exports = mongoose.model('Supplier', supplierSchema)
