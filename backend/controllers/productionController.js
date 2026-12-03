const ProductionPlan = require('../models/ProductionPlan')
const ProductionTask = require('../models/ProductionTask')
const Artisan = require('../models/Artisan')

const clusterFilter = (req) =>
  req.user.role === 'super_admin' ? {} : { clusterId: req.user.clusterId }

exports.getPlans = async (req, res, next) => {
  try {
    const filter = clusterFilter(req)
    if (req.query.status) filter.status = req.query.status
    const plans = await ProductionPlan.find(filter)
      .populate('productId', 'name code')
      .populate('orderId', 'orderNumber')
      .populate('supervisorId', 'name')
      .sort({ createdAt: -1 })
    res.json({ success: true, data: plans })
  } catch (err) { next(err) }
}

exports.getPlan = async (req, res, next) => {
  try {
    const plan = await ProductionPlan.findById(req.params.id)
      .populate('productId', 'name code')
      .populate('orderId', 'orderNumber totalAmount')
    if (!plan) return res.status(404).json({ success: false, message: 'Plan not found' })

    const tasks = await ProductionTask.find({ planId: plan._id })
      .populate('artisanId', 'name artisanCode skills')
    res.json({ success: true, data: { ...plan.toObject(), tasks } })
  } catch (err) { next(err) }
}

exports.createPlan = async (req, res, next) => {
  try {
    const clusterId = req.user.role === 'super_admin' ? req.body.clusterId : req.user.clusterId
    const plan = await ProductionPlan.create({ ...req.body, clusterId, createdBy: req.user._id })
    res.status(201).json({ success: true, data: plan })
  } catch (err) { next(err) }
}

exports.updatePlan = async (req, res, next) => {
  try {
    const plan = await ProductionPlan.findByIdAndUpdate(req.params.id, req.body, { new: true })
    if (!plan) return res.status(404).json({ success: false, message: 'Plan not found' })
    res.json({ success: true, data: plan })
  } catch (err) { next(err) }
}

exports.getTasks = async (req, res, next) => {
  try {
    const filter = clusterFilter(req)
    if (req.user.role === 'artisan') filter.artisanId = req.user.artisanId
    if (req.query.planId) filter.planId = req.query.planId
    if (req.query.artisanId) filter.artisanId = req.query.artisanId
    const tasks = await ProductionTask.find(filter)
      .populate('artisanId', 'name artisanCode')
      .populate('productId', 'name code')
      .populate('planId', 'planNumber')
      .sort({ createdAt: -1 })
    res.json({ success: true, data: tasks })
  } catch (err) { next(err) }
}

exports.assignTask = async (req, res, next) => {
  try {
    const clusterId = req.user.role === 'super_admin' ? req.body.clusterId : req.user.clusterId
    const task = await ProductionTask.create({ ...req.body, clusterId, assignedBy: req.user._id })
    res.status(201).json({ success: true, data: task })
  } catch (err) { next(err) }
}

exports.updateTaskProgress = async (req, res, next) => {
  try {
    const { completedQuantity, rejectedQuantity, status } = req.body
    const task = await ProductionTask.findById(req.params.id)
    if (!task) return res.status(404).json({ success: false, message: 'Task not found' })

    if (completedQuantity !== undefined) task.completedQuantity = completedQuantity
    if (rejectedQuantity !== undefined) task.rejectedQuantity = rejectedQuantity
    if (status) task.status = status
    await task.save()

    // Update parent plan totals
    const allTasks = await ProductionTask.find({ planId: task.planId })
    const totalCompleted = allTasks.reduce((s, t) => s + t.completedQuantity, 0)
    const totalRejected = allTasks.reduce((s, t) => s + t.rejectedQuantity, 0)
    await ProductionPlan.findByIdAndUpdate(task.planId, {
      completedQuantity: totalCompleted,
      rejectedQuantity: totalRejected,
    })

    res.json({ success: true, data: task })
  } catch (err) { next(err) }
}
