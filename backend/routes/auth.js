const router = require('express').Router()
const { register, login, getMe, updateProfile, changePassword } = require('../controllers/authController')
const { protect } = require('../middleware/auth')
const audit = require('../middleware/audit')

router.post('/register', register)
router.post('/login', login)
router.get('/me', protect, getMe)
router.put('/profile', protect, audit('update', 'profile'), updateProfile)
router.put('/change-password', protect, audit('change_password', 'profile'), changePassword)

module.exports = router
