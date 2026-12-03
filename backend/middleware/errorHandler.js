const errorHandler = (err, req, res, next) => {
  let statusCode = err.statusCode || 500
  let message = err.message || 'Server Error'

  if (err.name === 'CastError') {
    message = 'Resource not found'
    statusCode = 404
  }
  if (err.code === 11000) {
    const field = Object.keys(err.keyValue)[0]
    message = `${field} already exists`
    statusCode = 400
  }
  if (err.name === 'ValidationError') {
    message = Object.values(err.errors).map(e => e.message).join(', ')
    statusCode = 400
  }

  if (process.env.NODE_ENV === 'development') {
    console.error(err.stack)
  }

  res.status(statusCode).json({ success: false, message })
}

module.exports = errorHandler
