const mongoose = require('mongoose')

const artisanSchema = new mongoose.Schema({
  artisanCode: { type: String, unique: true },
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  clusterId: { type: mongoose.Schema.Types.ObjectId, ref: 'Cluster', required: true },
  name: { type: String, required: true },
  phone: String,
  email: String,
  address: String,
  skills: [String],
  experienceYears: { type: Number, default: 0 },
  wageType: { type: String, enum: ['daily', 'piece_rate', 'custom'], default: 'daily' },
  dailyWage: { type: Number, default: 0 },
  bankAccount: String,
  ifscCode: String,
  isActive: { type: Boolean, default: true },
  joinedDate: { type: Date, default: Date.now },
  photo: String,
}, { timestamps: true })

artisanSchema.pre('save', async function (next) {
  if (!this.artisanCode) {
    const count = await mongoose.model('Artisan').countDocuments()
    this.artisanCode = `ART-${String(count + 1).padStart(4, '0')}`
  }
  next()
})

artisanSchema.index({ clusterId: 1 })
artisanSchema.index({ artisanCode: 1 })

module.exports = mongoose.model('Artisan', artisanSchema)
