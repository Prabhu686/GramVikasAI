const router = require('express').Router()
const { getSuppliers, createSupplier, updateSupplier, deleteSupplier } = require('../controllers/supplierController')
const { protect, authorize } = require('../middleware/auth')

router.use(protect)
router.get('/', getSuppliers)
router.post('/', authorize('super_admin', 'cluster_manager'), createSupplier)
router.put('/:id', authorize('super_admin', 'cluster_manager'), updateSupplier)
router.delete('/:id', authorize('super_admin', 'cluster_manager'), deleteSupplier)

module.exports = router
