const router = require('express').Router()
const { getTransactions, stockIn, stockOut, adjust } = require('../controllers/inventoryController')
const { protect, authorize } = require('../middleware/auth')

router.use(protect)
router.get('/', getTransactions)
router.post('/stock-in', authorize('super_admin', 'cluster_manager'), stockIn)
router.post('/stock-out', authorize('super_admin', 'cluster_manager', 'supervisor'), stockOut)
router.post('/adjust', authorize('super_admin', 'cluster_manager'), adjust)

module.exports = router
