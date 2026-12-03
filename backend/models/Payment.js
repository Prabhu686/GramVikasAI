const mongoose = require('mongoose')

const paymentSchema = new mongoose.Schema({
  artisanId: { type: mongoose.Schema.Types.ObjectId, ref: 'Artisan', required: true },
  clusterId: { type: mongoose.Schema.Types.ObjectId, ref: 'Cluster', required: true },
  period: { month: Number, year: Number },
  totalEarned: { type: Number, default: 0 },
  advances: { type: Number, default: 0 },
  deductions: { type: Number, default: 0 },
  netPayable: { type: Number, default: 0 },
  paidAmount: { type: Number, default: 0 },
  pendingBalance: { type: Number, default: 0 },
  status: { type: String, enum: ['pending', 'partial', 'paid'], default: 'pending' },
  paymentDate: Date,
  paymentMethod: { type: String, enum: ['cash', 'bank_transfer', 'upi'], default: 'cash' },
  transactionRef: String,
  taskBreakdown: [{
    taskId: { type: mongoose.Schema.Types.ObjectId, ref: 'ProductionTask' },
    quantity: Number,
    rate: Number,
    amount: Number,
  }],
  processedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  notes: String,
}, { timestamps: true })

paymentSchema.index({ artisanId: 1, 'period.year': 1, 'period.month': 1 })
paymentSchema.index({ clusterId: 1, status: 1 })

module.exports = mongoose.model('Payment', paymentSchema)
