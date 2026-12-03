const router = require('express').Router()
const { getPurchaseOrders, createPurchaseOrder, approvePurchaseOrder, receiveGoods } = require('../controllers/procurementController')
const { protect, authorize } = require('../middleware/auth')
const audit = require('../middleware/audit')

router.use(protect)
router.get('/', getPurchaseOrders)
router.post('/', authorize('super_admin', 'cluster_manager'), audit('create', 'purchase_order'), createPurchaseOrder)
router.patch('/:id/approve', authorize('super_admin', 'cluster_manager'), audit('approve', 'purchase_order'), approvePurchaseOrder)
router.patch('/:id/receive', authorize('super_admin', 'cluster_manager'), audit('receive_goods', 'purchase_order'), receiveGoods)

module.exports = router
