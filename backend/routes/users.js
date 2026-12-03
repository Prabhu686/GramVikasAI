const router = require('express').Router()
const { getUsers, createUser, updateUser, toggleUser } = require('../controllers/userController')
const { protect, authorize } = require('../middleware/auth')

router.use(protect)
router.get('/', authorize('super_admin', 'cluster_manager'), getUsers)
router.post('/', authorize('super_admin'), createUser)
router.put('/:id', authorize('super_admin'), updateUser)
router.patch('/:id/toggle', authorize('super_admin'), toggleUser)

module.exports = router
