const mongoose = require('mongoose')

const orderItemSchema = new mongoose.Schema({
  productId: { type: mongoose.Schema.Types.ObjectId, ref: 'Product', required: true },
  productName: String,
  quantity: { type: Number, required: true, min: 1 },
  unitPrice: { type: Number, required: true },
  totalPrice: Number,
}, { _id: false })

const orderSchema = new mongoose.Schema({
  orderNumber: { type: String, unique: true },
  customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  clusterId: { type: mongoose.Schema.Types.ObjectId, ref: 'Cluster', required: true },
  items: [orderItemSchema],
  totalAmount: { type: Number, required: true },
  status: {
    type: String,
    enum: ['pending', 'approved', 'production', 'quality_check', 'ready', 'dispatched', 'delivered', 'cancelled'],
    default: 'pending',
  },
  deadline: Date,
  deliveryAddress: String,
  notes: String,
  approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  approvedAt: Date,
  dispatchedAt: Date,
  deliveredAt: Date,
  paymentStatus: { type: String, enum: ['pending', 'partial', 'paid'], default: 'pending' },
  paymentAmount: { type: Number, default: 0 },
}, { timestamps: true })

orderSchema.pre('save', async function (next) {
  if (!this.orderNumber) {
    const count = await mongoose.model('Order').countDocuments()
    this.orderNumber = `ORD-${Date.now().toString().slice(-6)}-${String(count + 1).padStart(3, '0')}`
  }
  if (this.items) {
    this.items.forEach(item => { item.totalPrice = item.quantity * item.unitPrice })
    this.totalAmount = this.items.reduce((sum, i) => sum + i.totalPrice, 0)
  }
  next()
})

orderSchema.index({ clusterId: 1, status: 1 })
orderSchema.index({ customerId: 1 })
orderSchema.index({ orderNumber: 1 })

module.exports = mongoose.model('Order', orderSchema)
