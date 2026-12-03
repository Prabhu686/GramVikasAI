const mongoose = require('mongoose')

const attendanceSchema = new mongoose.Schema({
  artisanId: { type: mongoose.Schema.Types.ObjectId, ref: 'Artisan', required: true },
  clusterId: { type: mongoose.Schema.Types.ObjectId, ref: 'Cluster', required: true },
  date: { type: Date, required: true },
  status: { type: String, enum: ['present', 'absent', 'leave', 'half_day'], default: 'present' },
  checkIn: Date,
  checkOut: Date,
  hoursWorked: { type: Number, default: 0 },
  notes: String,
  markedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
}, { timestamps: true })

attendanceSchema.index({ artisanId: 1, date: 1 }, { unique: true })
attendanceSchema.index({ clusterId: 1, date: 1 })

module.exports = mongoose.model('Attendance', attendanceSchema)
