const router = require('express').Router()
const { getPlans, getPlan, createPlan, updatePlan, getTasks, assignTask, updateTaskProgress } = require('../controllers/productionController')
const { protect, authorize } = require('../middleware/auth')
const audit = require('../middleware/audit')

router.use(protect)
router.get('/plans', getPlans)
router.get('/plans/:id', getPlan)
router.post('/plans', authorize('super_admin', 'cluster_manager', 'supervisor'), audit('create', 'production_plan'), createPlan)
router.put('/plans/:id', authorize('super_admin', 'cluster_manager', 'supervisor'), audit('update', 'production_plan'), updatePlan)
router.get('/tasks', getTasks)
router.post('/tasks', authorize('super_admin', 'cluster_manager', 'supervisor'), audit('assign', 'production_task'), assignTask)
router.patch('/tasks/:id/progress', audit('progress_update', 'production_task'), updateTaskProgress)

module.exports = router
