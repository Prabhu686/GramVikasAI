/**
 * AI Engine Proxy
 * Forwards requests from the main Express server to the FastAPI AI engine.
 * All routes require authentication.
 */
const router = require('express').Router()
const axios = require('axios')
const { protect } = require('../middleware/auth')

const AI_URL = process.env.AI_ENGINE_URL || 'http://localhost:8000'

// Health check — no auth required for infra monitoring
router.get('/health', async (req, res) => {
  try {
    const { data } = await axios.get(`${AI_URL}/api/ai/health`, { timeout: 5000 })
    res.json(data)
  } catch (err) {
    res.status(503).json({ status: 'unavailable', error: err.message })
  }
})

// Generic proxy helper
const proxy = (aiPath) => [
  protect,
  async (req, res, next) => {
    try {
      const { data } = await axios({
        method: req.method,
        url: `${AI_URL}${aiPath}`,
        data: req.body,
        params: req.query,
        timeout: 30000,
      })
      res.json(data)
    } catch (err) {
      next(err)
    }
  },
]

// AI Business Assistant — injects verified user context (role + cluster)
// so the Python engine can scope DB queries; clients cannot spoof these.
router.post('/assistant/ask', protect, async (req, res, next) => {
  try {
    const { question } = req.body
    if (!question || typeof question !== 'string' || !question.trim()) {
      return res.status(400).json({ success: false, message: 'A question is required' })
    }
    const { data } = await axios.post(`${AI_URL}/api/ai/assistant/ask`, {
      question: question.trim().slice(0, 500),
      context: {
        role: req.user.role,
        user_id: String(req.user._id),
        cluster_id: req.user.clusterId ? String(req.user.clusterId) : null,
      },
    }, { timeout: 30000 })
    res.json(data)
  } catch (err) {
    next(err)
  }
})

// AI feature status probes (placeholder routes report implemented:false)
router.get('/forecast/status',   ...proxy('/api/ai/forecast/status'))
router.get('/allocation/status', ...proxy('/api/ai/allocation/status'))
router.get('/quality/status',    ...proxy('/api/ai/quality/status'))
router.get('/inventory/status',  ...proxy('/api/ai/inventory/status'))
router.get('/assistant/status',  ...proxy('/api/ai/assistant/status'))

module.exports = router
