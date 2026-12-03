const router = require('express').Router()
const { getMaterials, getMaterial, createMaterial, updateMaterial } = require('../controllers/materialController')
const { protect, authorize } = require('../middleware/auth')

router.use(protect)
router.get('/', getMaterials)
router.get('/:id', getMaterial)
router.post('/', authorize('super_admin', 'cluster_manager'), createMaterial)
router.put('/:id', authorize('super_admin', 'cluster_manager'), updateMaterial)

module.exports = router
