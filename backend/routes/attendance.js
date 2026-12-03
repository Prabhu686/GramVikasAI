const router = require('express').Router()
const { getAttendance, markAttendance, bulkMarkAttendance, getMonthlyReport } = require('../controllers/attendanceController')
const { protect, authorize } = require('../middleware/auth')

router.use(protect)
router.get('/', getAttendance)
router.get('/monthly-report', authorize('super_admin', 'cluster_manager', 'supervisor'), getMonthlyReport)
router.post('/', authorize('super_admin', 'cluster_manager', 'supervisor'), markAttendance)
router.post('/bulk', authorize('super_admin', 'cluster_manager', 'supervisor'), bulkMarkAttendance)

module.exports = router
