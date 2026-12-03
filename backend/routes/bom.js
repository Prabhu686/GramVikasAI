const router = require('express').Router()
const { getBOM, createOrUpdateBOM, calculateRequirements } = require('../controllers/bomController')
const { protect, authorize } = require('../middleware/auth')

router.use(protect)
router.get('/:productId', getBOM)
router.post('/', authorize('super_admin', 'cluster_manager'), createOrUpdateBOM)
router.post('/calculate', calculateRequirements)

module.exports = router
