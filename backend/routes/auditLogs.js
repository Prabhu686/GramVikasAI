const router = require('express').Router()
const AuditLog = require('../models/AuditLog')
const { protect, authorize } = require('../middleware/auth')

router.use(protect, authorize('super_admin', 'cluster_manager'))

// GET /api/audit-logs?page=1&limit=50&userId=&action=
router.get('/', async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1)
    const limit = Math.min(100, parseInt(req.query.limit) || 50)
    const filter = {}
    if (req.user.role !== 'super_admin') filter.clusterId = req.user.clusterId
    if (req.query.userId) filter.userId = req.query.userId
    if (req.query.action) filter.action = req.query.action

    const [logs, total] = await Promise.all([
      AuditLog.find(filter)
        .populate('userId', 'name email role')
        .sort({ createdAt: -1 })
        .skip((page - 1) * limit)
        .limit(limit),
      AuditLog.countDocuments(filter),
    ])
    res.json({ success: true, data: logs, pagination: { page, limit, total, pages: Math.ceil(total / limit) } })
  } catch (err) { next(err) }
})

module.exports = router
