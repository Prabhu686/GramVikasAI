const AuditLog = require('../models/AuditLog')

const audit = (action, resource) => async (req, res, next) => {
  const originalJson = res.json.bind(res)
  res.json = async (body) => {
    if (body?.success !== false && req.user) {
      try {
        await AuditLog.create({
          userId: req.user._id,
          clusterId: req.user.clusterId,
          action,
          resource,
          resourceId: body?.data?._id,
          ip: req.ip,
          userAgent: req.get('user-agent'),
        })
      } catch {}
    }
    return originalJson(body)
  }
  next()
}

module.exports = audit
