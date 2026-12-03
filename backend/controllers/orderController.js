const Order = require('../models/Order')
const Product = require('../models/Product')

const clusterFilter = (req) =>
  req.user.role === 'super_admin' ? {} : { clusterId: req.user.clusterId }

exports.getOrders = async (req, res, next) => {
  try {
    // customers: scope to their own orders, ignore clusterId filter
    const filter = req.user.role === 'customer'
      ? { customerId: req.user._id }
      : clusterFilter(req)
    if (req.query.status) filter.status = req.query.status
    const orders = await Order.find(filter)
      .populate('customerId', 'name email phone')
      .populate('items.productId', 'name code')
      .sort({ createdAt: -1 })
    res.json({ success: true, data: orders })
  } catch (err) { next(err) }
}

exports.getOrder = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id)
      .populate('customerId', 'name email phone')
      .populate('items.productId', 'name code unitPrice')
      .populate('approvedBy', 'name')
    if (!order) return res.status(404).json({ success: false, message: 'Order not found' })
    res.json({ success: true, data: order })
  } catch (err) { next(err) }
}

exports.createOrder = async (req, res, next) => {
  try {
    const customerId = req.user.role === 'customer' ? req.user._id : req.body.customerId

    // Enrich items with product prices; derive cluster from the product for customer orders
    let productClusterId
    const enrichedItems = await Promise.all(req.body.items.map(async (item) => {
      const product = await Product.findById(item.productId)
      if (!product) throw Object.assign(new Error('Product not found in order items'), { statusCode: 400 })
      productClusterId = productClusterId || product.clusterId
      return {
        ...item,
        productName: product.name,
        unitPrice: item.unitPrice || product.unitPrice,
      }
    }))

    const clusterId =
      req.user.role === 'super_admin' || req.user.role === 'customer'
        ? (req.body.clusterId || productClusterId)
        : req.user.clusterId

    const order = await Order.create({ ...req.body, clusterId, customerId, items: enrichedItems })
    res.status(201).json({ success: true, data: order })
  } catch (err) { next(err) }
}

exports.updateOrderStatus = async (req, res, next) => {
  try {
    const { status } = req.body
    const order = await Order.findById(req.params.id)
    if (!order) return res.status(404).json({ success: false, message: 'Order not found' })

    const validTransitions = {
      pending: ['approved', 'cancelled'],
      approved: ['production', 'cancelled'],
      production: ['quality_check'],
      quality_check: ['ready'],
      ready: ['dispatched'],
      dispatched: ['delivered'],
    }

    if (!validTransitions[order.status]?.includes(status)) {
      return res.status(400).json({ success: false, message: `Cannot transition from ${order.status} to ${status}` })
    }

    order.status = status
    if (status === 'approved') { order.approvedBy = req.user._id; order.approvedAt = new Date() }
    if (status === 'dispatched') order.dispatchedAt = new Date()
    if (status === 'delivered') order.deliveredAt = new Date()
    await order.save()
    res.json({ success: true, data: order })
  } catch (err) { next(err) }
}

exports.updateOrder = async (req, res, next) => {
  try {
    const order = await Order.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true })
    if (!order) return res.status(404).json({ success: false, message: 'Order not found' })
    res.json({ success: true, data: order })
  } catch (err) { next(err) }
}
