const Order = require('../models/Order')
const Artisan = require('../models/Artisan')
const Cluster = require('../models/Cluster')
const Material = require('../models/Material')
const ProductionPlan = require('../models/ProductionPlan')
const ProductionTask = require('../models/ProductionTask')
const Payment = require('../models/Payment')
const QualityInspection = require('../models/QualityInspection')
const Attendance = require('../models/Attendance')
const Product = require('../models/Product')

const clusterFilter = (req) =>
  req.user.role === 'super_admin' ? {} : { clusterId: req.user.clusterId }

exports.getDashboard = async (req, res, next) => {
  try {
    const cf = clusterFilter(req)
    const role = req.user.role

    // Order trend last 6 months
    const sixMonthsAgo = new Date()
    sixMonthsAgo.setMonth(sixMonthsAgo.getMonth() - 5)
    sixMonthsAgo.setDate(1)

    const orderTrendRaw = await Order.aggregate([
      { $match: { ...cf, createdAt: { $gte: sixMonthsAgo } } },
      { $group: { _id: { year: { $year: '$createdAt' }, month: { $month: '$createdAt' } }, orders: { $sum: 1 }, revenue: { $sum: '$totalAmount' } } },
      { $sort: { '_id.year': 1, '_id.month': 1 } },
    ])

    const months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
    const orderTrend = orderTrendRaw.map(r => ({
      month: months[r._id.month - 1],
      orders: r.orders,
      revenue: r.revenue,
    }))

    // Production by product
    const productionData = await ProductionPlan.aggregate([
      { $match: { ...cf } },
      { $group: { _id: '$productId', quantity: { $sum: '$completedQuantity' } } },
      { $lookup: { from: 'products', localField: '_id', foreignField: '_id', as: 'product' } },
      { $unwind: { path: '$product', preserveNullAndEmptyArrays: true } },
      { $project: { product: { $ifNull: ['$product.name', 'Unknown'] }, quantity: 1 } },
      { $limit: 6 },
    ])

    let stats = {}
    const alerts = []

    if (role === 'super_admin') {
      const [clusters, artisans, orders, revenueData] = await Promise.all([
        Cluster.countDocuments({ isActive: true }),
        Artisan.countDocuments({ isActive: true }),
        Order.countDocuments(),
        Order.aggregate([{ $group: { _id: null, total: { $sum: '$totalAmount' } } }]),
      ])
      stats = { clusters, artisans, orders, revenue: revenueData[0]?.total || 0 }
    }

    if (role === 'cluster_manager') {
      const [artisans, activeOrders, inProduction, pendingPaymentsData] = await Promise.all([
        Artisan.countDocuments({ ...cf, isActive: true }),
        Order.countDocuments({ ...cf, status: { $in: ['pending', 'approved', 'production'] } }),
        ProductionPlan.countDocuments({ ...cf, status: 'in_progress' }),
        Payment.aggregate([{ $match: { ...cf, status: { $in: ['pending', 'partial'] } } }, { $group: { _id: null, total: { $sum: '$netPayable' } } }]),
      ])
      stats = { artisans, activeOrders, inProduction, pendingPayments: pendingPaymentsData[0]?.total || 0 }

      // Low stock alerts
      const lowStock = await Material.find({ ...cf, $expr: { $lte: ['$currentStock', '$minimumStock'] } }).limit(3)
      lowStock.forEach(m => alerts.push({ type: 'warning', message: `Low stock: ${m.name} (${m.currentStock} ${m.unit} remaining)` }))
    }

    if (role === 'supervisor') {
      const [assignedTasks, completedToday, delayedTasks, pendingQC] = await Promise.all([
        ProductionTask.countDocuments({ ...cf, status: { $in: ['assigned', 'in_progress'] } }),
        ProductionTask.countDocuments({ ...cf, status: 'completed', updatedAt: { $gte: new Date(new Date().setHours(0, 0, 0, 0)) } }),
        ProductionTask.countDocuments({ ...cf, status: { $in: ['assigned', 'in_progress'] }, deadline: { $lt: new Date() } }),
        QualityInspection.countDocuments({ ...cf, status: 'pending' }),
      ])
      stats = { assignedTasks, completedToday, delayedTasks, pendingQC }
    }

    if (role === 'artisan' && req.user.artisanId) {
      const artisanFilter = { artisanId: req.user.artisanId }
      const now = new Date()
      const [myTasks, completed, earningsData, attendanceData] = await Promise.all([
        ProductionTask.countDocuments({ ...artisanFilter, status: { $in: ['assigned', 'in_progress'] } }),
        ProductionTask.countDocuments({ ...artisanFilter, status: { $in: ['completed', 'approved'] } }),
        Payment.aggregate([{ $match: { ...artisanFilter, 'period.month': now.getMonth() + 1, 'period.year': now.getFullYear() } }, { $group: { _id: null, total: { $sum: '$netPayable' } } }]),
        Attendance.countDocuments({ ...artisanFilter, status: 'present', date: { $gte: new Date(now.getFullYear(), now.getMonth(), 1) } }),
      ])
      const workingDays = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate()
      stats = { myTasks, completed, monthEarnings: earningsData[0]?.total || 0, attendancePct: Math.round((attendanceData / workingDays) * 100) }
    }

    if (role === 'customer') {
      const [myOrders, inProgress, delivered, products] = await Promise.all([
        Order.countDocuments({ customerId: req.user._id }),
        Order.countDocuments({ customerId: req.user._id, status: { $in: ['approved', 'production', 'quality_check', 'ready', 'dispatched'] } }),
        Order.countDocuments({ customerId: req.user._id, status: 'delivered' }),
        Product.countDocuments({ isActive: true }),
      ])
      stats = { myOrders, inProgress, delivered, products }
    }

    res.json({ success: true, data: { ...stats, orderTrend, productionData, alerts } })
  } catch (err) { next(err) }
}

exports.getOrderAnalytics = async (req, res, next) => {
  try {
    const cf = clusterFilter(req)
    const [statusBreakdown, monthlyRevenue] = await Promise.all([
      Order.aggregate([{ $match: cf }, { $group: { _id: '$status', count: { $sum: 1 } } }]),
      Order.aggregate([
        { $match: { ...cf, createdAt: { $gte: new Date(new Date().setFullYear(new Date().getFullYear() - 1)) } } },
        { $group: { _id: { year: { $year: '$createdAt' }, month: { $month: '$createdAt' } }, revenue: { $sum: '$totalAmount' }, count: { $sum: 1 } } },
        { $sort: { '_id.year': 1, '_id.month': 1 } },
      ]),
    ])
    res.json({ success: true, data: { statusBreakdown, monthlyRevenue } })
  } catch (err) { next(err) }
}

exports.getProductionAnalytics = async (req, res, next) => {
  try {
    const cf = clusterFilter(req)
    const [planStatus, artisanPerformance] = await Promise.all([
      ProductionPlan.aggregate([{ $match: cf }, { $group: { _id: '$status', count: { $sum: 1 } } }]),
      ProductionTask.aggregate([
        { $match: { ...cf, status: { $in: ['completed', 'approved'] } } },
        { $group: { _id: '$artisanId', completed: { $sum: '$completedQuantity' } } },
        { $lookup: { from: 'artisans', localField: '_id', foreignField: '_id', as: 'artisan' } },
        { $unwind: '$artisan' },
        { $project: { name: '$artisan.name', completed: 1 } },
        { $sort: { completed: -1 } },
        { $limit: 8 },
      ]),
    ])
    res.json({ success: true, data: { planStatus, artisanPerformance } })
  } catch (err) { next(err) }
}
