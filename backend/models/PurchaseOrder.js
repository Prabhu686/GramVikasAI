const mongoose = require('mongoose')

const poItemSchema = new mongoose.Schema({
  materialId: { type: mongoose.Schema.Types.ObjectId, ref: 'Material', required: true },
  materialName: String,
  quantity: { type: Number, required: true, min: 0.01 },
  unitPrice: { type: Number, required: true, min: 0 },
  totalPrice: Number,
  receivedQty: { type: Number, default: 0 },
}, { _id: false })

const purchaseOrderSchema = new mongoose.Schema({
  poNumber: { type: String, unique: true },
  clusterId: { type: mongoose.Schema.Types.ObjectId, ref: 'Cluster', required: true },
  supplierId: { type: mongoose.Schema.Types.ObjectId, ref: 'Supplier', required: true },
  items: [poItemSchema],
  totalAmount: { type: Number, default: 0 },
  status: {
    type: String,
    enum: ['draft', 'pending', 'approved', 'ordered', 'partial', 'received', 'cancelled'],
    default: 'draft',
  },
  requestedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  approvedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  expectedDelivery: Date,
  receivedDate: Date,
  notes: String,
}, { timestamps: true })

purchaseOrderSchema.pre('save', async function (next) {
  if (!this.poNumber) {
    const count = await mongoose.model('PurchaseOrder').countDocuments()
    this.poNumber = `PO-${Date.now().toString().slice(-6)}-${String(count + 1).padStart(3, '0')}`
  }
  if (this.items) {
    this.items.forEach(i => { i.totalPrice = i.quantity * i.unitPrice })
    this.totalAmount = this.items.reduce((s, i) => s + i.totalPrice, 0)
  }
  next()
})

purchaseOrderSchema.index({ clusterId: 1, status: 1 })

module.exports = mongoose.model('PurchaseOrder', purchaseOrderSchema)
