const mongoose = require('mongoose')

const auditLogSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  clusterId: { type: mongoose.Schema.Types.ObjectId, ref: 'Cluster' },
  action: { type: String, required: true },
  resource: String,
  resourceId: mongoose.Schema.Types.ObjectId,
  details: mongoose.Schema.Types.Mixed,
  ip: String,
  userAgent: String,
}, { timestamps: true })

auditLogSchema.index({ userId: 1, createdAt: -1 })
auditLogSchema.index({ clusterId: 1, createdAt: -1 })

module.exports = mongoose.model('AuditLog', auditLogSchema)
