const router = require('express').Router()
const Notification = require('../models/Notification')
const { protect } = require('../middleware/auth')

router.use(protect)

// GET /api/notifications  — my unread + recent notifications
router.get('/', async (req, res, next) => {
  try {
    const notes = await Notification.find({ userId: req.user._id })
      .sort({ createdAt: -1 })
      .limit(50)
    const unread = notes.filter(n => !n.isRead).length
    res.json({ success: true, data: notes, unread })
  } catch (err) { next(err) }
})

// PATCH /api/notifications/:id/read
router.patch('/:id/read', async (req, res, next) => {
  try {
    await Notification.findOneAndUpdate({ _id: req.params.id, userId: req.user._id }, { isRead: true })
    res.json({ success: true })
  } catch (err) { next(err) }
})

// PATCH /api/notifications/read-all
router.patch('/read-all', async (req, res, next) => {
  try {
    await Notification.updateMany({ userId: req.user._id, isRead: false }, { isRead: true })
    res.json({ success: true })
  } catch (err) { next(err) }
})

module.exports = router
