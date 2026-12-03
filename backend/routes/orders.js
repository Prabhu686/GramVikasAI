const router = require('express').Router()
const { getOrders, getOrder, createOrder, updateOrderStatus, updateOrder } = require('../controllers/orderController')
const { protect, authorize } = require('../middleware/auth')
const audit = require('../middleware/audit')

router.use(protect)
router.get('/', getOrders)
router.get('/:id', getOrder)
router.post('/', authorize('super_admin', 'cluster_manager', 'customer'), audit('create', 'order'), createOrder)
router.put('/:id/status', authorize('super_admin', 'cluster_manager'), audit('update_status', 'order'), updateOrderStatus)
router.put('/:id', authorize('super_admin', 'cluster_manager'), updateOrder)

module.exports = router
