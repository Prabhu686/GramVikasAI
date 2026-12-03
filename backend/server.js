require('dotenv').config()
const express = require('express')
const cors = require('cors')
const morgan = require('morgan')
const rateLimit = require('express-rate-limit')
const connectDB = require('./config/db')
const errorHandler = require('./middleware/errorHandler')

connectDB()

const app = express()

app.use(cors({ origin: '*', credentials: true }))
app.use(express.json({ limit: '10mb' }))
app.use(morgan('dev'))
app.use(rateLimit({ windowMs: 15 * 60 * 1000, max: 500 }))

// Routes
app.use('/api/auth', require('./routes/auth'))
app.use('/api/users', require('./routes/users'))
app.use('/api/clusters', require('./routes/clusters'))
app.use('/api/artisans', require('./routes/artisans'))
app.use('/api/attendance', require('./routes/attendance'))
app.use('/api/suppliers', require('./routes/suppliers'))
app.use('/api/materials', require('./routes/materials'))
app.use('/api/inventory', require('./routes/inventory'))
app.use('/api/bom', require('./routes/bom'))
app.use('/api/orders', require('./routes/orders'))
app.use('/api/procurement', require('./routes/procurement'))
app.use('/api/production', require('./routes/production'))
app.use('/api/quality', require('./routes/quality'))
app.use('/api/payments', require('./routes/payments'))
app.use('/api/analytics', require('./routes/analytics'))
app.use('/api/products', require('./routes/products'))
app.use('/api/ai', require('./routes/ai'))
app.use('/api/audit-logs', require('./routes/auditLogs'))
app.use('/api/notifications', require('./routes/notifications'))

app.get('/api/health', (req, res) => res.json({ status: 'ok', timestamp: new Date() }))

app.use(errorHandler)

const PORT = process.env.PORT || 5000
app.listen(PORT, () => console.log(`[gramvikas] Server running on port ${PORT}`))
