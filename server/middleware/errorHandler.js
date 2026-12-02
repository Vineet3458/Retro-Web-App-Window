export function asyncHandler(fn) {
  return function wrappedHandler(req, res, next) {
    Promise.resolve(fn(req, res, next)).catch(next)
  }
}

export function notFoundHandler(req, res) {
  res.status(404).json({
    ok: false,
    error: `Endpoint not found: ${req.method} ${req.originalUrl}`,
  })
}

export function errorHandler(err, req, res, _next) {
  let statusCode = err.statusCode || err.status || 500
  let message = err.message || 'Internal server error'
  let details = err.details

  if (err.name === 'ValidationError') {
    statusCode = 400
    const errors = Object.values(err.errors || {}).map((e) => e.message)
    message = errors[0] || 'Validation error'
    details = errors
  } else if (err.name === 'CastError') {
    statusCode = 400
    message = `Invalid identifier format for ${err.path || 'parameter'}`
  } else if (err.code === 11000) {
    statusCode = 409
    const keys = Object.keys(err.keyPattern || {})
    message = `Duplicate value for ${keys.join(', ') || 'unique field'}`
  } else if (err.type === 'entity.too.large') {
    statusCode = 413
    message = 'Request payload exceeds maximum allowed size'
  } else if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    statusCode = 400
    message = 'Malformed JSON request body'
  }

  if (statusCode >= 500) {
    console.error(`[error] ${req.method} ${req.originalUrl}:`, err)
  }

  res.status(statusCode).json({
    ok: false,
    error: message,
    ...(details ? { details } : {}),
  })
}
