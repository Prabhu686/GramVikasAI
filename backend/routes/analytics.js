const router = require('express').Router()
const { getDashboard, getOrderAnalytics, getProductionAnalytics } = require('../controllers/analyticsController')
const { protect } = require('../middleware/auth')

router.use(protect)
router.get('/dashboard', getDashboard)
router.get('/orders', getOrderAnalytics)
router.get('/production', getProductionAnalytics)

module.exports = router
