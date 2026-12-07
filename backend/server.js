require('dotenv').config()
const express = require('express')
const cors = require('cors')
const morgan = require('morgan')
const rateLimit = require('express-rate-limit')
const connectDB = require('./config/db')
const errorHandler = require('./middleware/errorHandler')

connectDB()

const app = express()

const allowedOrigins = [
  'http://localhost:5173',
  'http://localhost:4173',
  process.env.FRONTEND_URL,
].filter(Boolean)

app.use(cors({
  origin: (origin, callback) => {
    // allow requests with no origin (mobile apps, curl, Render health checks)
    if (!origin) return callback(null, true)
    if (allowedOrigins.includes(origin) || origin.endsWith('.vercel.app')) {
      return callback(null, true)
    }
    callback(new Error('CORS: origin not allowed'))
  },
  credentials: true,
}))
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

// One-time seed endpoint — secured with SEED_SECRET env var
// Remove this route after seeding in production
app.post('/api/seed', async (req, res) => {
  const secret = req.headers['x-seed-secret']
  if (!secret || secret !== (process.env.SEED_SECRET || 'gramvikas-seed-2026')) {
    return res.status(401).json({ success: false, message: 'Unauthorized' })
  }
  try {
    // Run seed inline without disconnecting
    const User = require('./models/User')
    const existing = await User.countDocuments()
    if (existing > 0) {
      return res.json({ success: true, message: `Already seeded — ${existing} users exist. Clear DB first if you want to re-seed.` })
    }
    // spawn seed as child process so it can disconnect safely
    const { exec } = require('child_process')
    exec('node utils/seed.js', { cwd: __dirname }, (err, stdout, stderr) => {
      if (err) console.error('Seed error:', stderr)
      else console.log('Seed output:', stdout)
    })
    res.json({ success: true, message: 'Seed started in background — check Render logs in 30 seconds' })
  } catch (err) {
    res.status(500).json({ success: false, message: err.message })
  }
})

app.use(errorHandler)

const PORT = process.env.PORT || 5000
app.listen(PORT, () => console.log(`[gramvikas] Server running on port ${PORT}`))
