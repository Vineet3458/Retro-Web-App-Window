/**
 * Lightweight in-memory fixed-window rate limiter keyed by client IP.
 */
export function createRateLimiter({
  windowMs = 60_000,
  max = 10,
  message = 'Too many requests. Please wait a moment and try again.',
} = {}) {
  const hits = new Map()

  const timer = setInterval(() => {
    const now = Date.now()
    for (const [key, entry] of hits.entries()) {
      if (entry.resetAt <= now) {
        hits.delete(key)
      }
    }
  }, Math.max(windowMs, 30_000))
  timer.unref()

  return (req, res, next) => {
    const forwarded = req.headers['x-forwarded-for']
    const ip =
      (typeof forwarded === 'string' && forwarded.split(',')[0].trim()) ||
      req.ip ||
      req.socket?.remoteAddress ||
      'unknown'

    const now = Date.now()
    let entry = hits.get(ip)
    if (!entry || entry.resetAt <= now) {
      entry = { count: 0, resetAt: now + windowMs }
      hits.set(ip, entry)
    }

    entry.count += 1
    const remaining = Math.max(max - entry.count, 0)
    const retryAfterSec = Math.max(Math.ceil((entry.resetAt - now) / 1000), 1)

    res.setHeader('X-RateLimit-Limit', String(max))
    res.setHeader('X-RateLimit-Remaining', String(remaining))

    if (entry.count > max) {
      res.setHeader('Retry-After', String(retryAfterSec))
      return res.status(429).json({
        ok: false,
        error: message,
      })
    }

    return next()
  }
}

export const messageRateLimiter = createRateLimiter({
  windowMs: 60_000,
  max: 12,
  message: 'Rate limit exceeded for messages. Please wait before sending another message.',
})
