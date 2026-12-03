const router = require('express').Router()
const { getInspections, createInspection, updateInspection } = require('../controllers/qualityController')
const { protect, authorize } = require('../middleware/auth')
const audit = require('../middleware/audit')

router.use(protect)
router.get('/', getInspections)
router.post('/', authorize('super_admin', 'cluster_manager', 'supervisor'), audit('create', 'quality_inspection'), createInspection)
router.put('/:id', authorize('super_admin', 'cluster_manager', 'supervisor'), audit('update', 'quality_inspection'), updateInspection)

module.exports = router
