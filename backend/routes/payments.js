const router = require('express').Router()
const { getPayments, calculateWages, createPayment, updatePayment } = require('../controllers/paymentController')
const { protect, authorize } = require('../middleware/auth')
const audit = require('../middleware/audit')

router.use(protect)
router.get('/', getPayments)
router.post('/calculate', authorize('super_admin', 'cluster_manager'), calculateWages)
router.post('/', authorize('super_admin', 'cluster_manager'), audit('create', 'payment'), createPayment)
router.put('/:id', authorize('super_admin', 'cluster_manager'), audit('update', 'payment'), updatePayment)

module.exports = router
