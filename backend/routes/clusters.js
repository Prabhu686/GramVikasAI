const router = require('express').Router()
const { getClusters, getCluster, createCluster, updateCluster, deleteCluster } = require('../controllers/clusterController')
const { protect, authorize } = require('../middleware/auth')

router.use(protect)
router.get('/', getClusters)
router.get('/:id', getCluster)
router.post('/', authorize('super_admin'), createCluster)
router.put('/:id', authorize('super_admin'), updateCluster)
router.delete('/:id', authorize('super_admin'), deleteCluster)

module.exports = router
