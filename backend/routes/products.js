const router = require('express').Router()
const Product = require('../models/Product')
const { protect, authorize } = require('../middleware/auth')

router.use(protect)

router.get('/', async (req, res, next) => {
  try {
    // super_admin sees all; customer sees all active products (they have no cluster);
    // staff roles see their cluster's products only
    const filter = (req.user.role === 'super_admin' || req.user.role === 'customer')
      ? { isActive: true }
      : { clusterId: req.user.clusterId, isActive: true }
    const products = await Product.find(filter).populate('clusterId', 'name')
    res.json({ success: true, data: products })
  } catch (err) { next(err) }
})

router.get('/:id', async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id)
    if (!product) return res.status(404).json({ success: false, message: 'Product not found' })
    res.json({ success: true, data: product })
  } catch (err) { next(err) }
})

router.post('/', authorize('super_admin', 'cluster_manager'), async (req, res, next) => {
  try {
    const clusterId = req.user.role === 'super_admin' ? req.body.clusterId : req.user.clusterId
    const product = await Product.create({ ...req.body, clusterId })
    res.status(201).json({ success: true, data: product })
  } catch (err) { next(err) }
})

router.put('/:id', authorize('super_admin', 'cluster_manager'), async (req, res, next) => {
  try {
    const product = await Product.findByIdAndUpdate(req.params.id, req.body, { new: true })
    if (!product) return res.status(404).json({ success: false, message: 'Product not found' })
    res.json({ success: true, data: product })
  } catch (err) { next(err) }
})

module.exports = router
