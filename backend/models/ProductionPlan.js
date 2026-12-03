const mongoose = require('mongoose')

const productionPlanSchema = new mongoose.Schema({
  planNumber: { type: String, unique: true },
  orderId: { type: mongoose.Schema.Types.ObjectId, ref: 'Order' },
  clusterId: { type: mongoose.Schema.Types.ObjectId, ref: 'Cluster', required: true },
  productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  plannedQuantity: { type: Number, required: true, min: 1 },
  completedQuantity: { type: Number, default: 0 },
  rejectedQuantity: { type: Number, default: 0 },
  startDate: { type: Date, required: true },
  deadline: { type: Date, required: true },
  status: {
    type: String,
    enum: ['planned', 'in_progress', 'completed', 'on_hold', 'cancelled'],
    default: 'planned',
  },
  supervisorId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  notes: String,
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true })

productionPlanSchema.virtual('remainingQuantity').get(function () {
  return this.plannedQuantity - this.completedQuantity - this.rejectedQuantity
})

productionPlanSchema.pre('save', async function (next) {
  if (!this.planNumber) {
    const count = await mongoose.model('ProductionPlan').countDocuments()
    this.planNumber = `PP-${Date.now().toString().slice(-6)}-${String(count + 1).padStart(3, '0')}`
  }
  next()
})

productionPlanSchema.index({ clusterId: 1, status: 1 })
productionPlanSchema.index({ orderId: 1 })

module.exports = mongoose.model('ProductionPlan', productionPlanSchema)
