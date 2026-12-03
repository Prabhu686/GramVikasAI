const router = require('express').Router()
const { getArtisans, getArtisan, createArtisan, updateArtisan, deactivateArtisan } = require('../controllers/artisanController')
const { protect, authorize } = require('../middleware/auth')

router.use(protect)
router.get('/', getArtisans)
router.get('/:id', getArtisan)
router.post('/', authorize('super_admin', 'cluster_manager'), createArtisan)
router.put('/:id', authorize('super_admin', 'cluster_manager'), updateArtisan)
router.delete('/:id', authorize('super_admin', 'cluster_manager'), deactivateArtisan)

module.exports = router
