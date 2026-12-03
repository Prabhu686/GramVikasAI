const mongoose = require('mongoose')
const bcrypt = require('bcryptjs')

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  password: { type: String, required: true, minlength: 6, select: false },
  role: {
    type: String,
    enum: ['super_admin', 'cluster_manager', 'supervisor', 'artisan', 'customer'],
    default: 'customer',
  },
  phone: { type: String, trim: true },
  clusterId: { type: mongoose.Schema.Types.ObjectId, ref: 'Cluster' },
  artisanId: { type: mongoose.Schema.Types.ObjectId, ref: 'Artisan' },
  isActive: { type: Boolean, default: true },
  avatar: { type: String },
  language: { type: String, enum: ['en', 'ta'], default: 'en' },
}, { timestamps: true })

userSchema.pre('save', async function (next) {
  if (!this.isModified('password')) return next()
  this.password = await bcrypt.hash(this.password, 12)
  next()
})

userSchema.methods.matchPassword = async function (entered) {
  return bcrypt.compare(entered, this.password)
}

userSchema.index({ email: 1 })
userSchema.index({ role: 1, clusterId: 1 })

module.exports = mongoose.model('User', userSchema)
