const mongoose = require('mongoose')

const clusterSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  code: { type: String, required: true, unique: true, uppercase: true },
  location: {
    village: String,
    district: String,
    state: String,
    pincode: String,
  },
  managerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  specialization: [String],
  description: String,
  isActive: { type: Boolean, default: true },
  contactPhone: String,
  contactEmail: String,
}, { timestamps: true })

clusterSchema.index({ code: 1 })

module.exports = mongoose.model('Cluster', clusterSchema)
