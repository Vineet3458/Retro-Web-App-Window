import mongoose from 'mongoose'
import env from '../config/env.js'

function validationError(message, statusCode = 400) {
  const err = new Error(message)
  err.statusCode = statusCode
  return err
}

export function requireFields(fields = []) {
  return (req, _res, next) => {
    const body = req.body || {}
    const missing = fields.filter((f) => {
      const val = body[f]
      return val === undefined || val === null || (typeof val === 'string' && val.trim() === '')
    })
    if (missing.length > 0) {
      return next(validationError(`Missing required field(s): ${missing.join(', ')}`, 400))
    }
    return next()
  }
}

export function validateBody(validator) {
  return (req, _res, next) => {
    try {
      const msg = validator(req.body || {}, req)
      if (msg) {
        return next(validationError(msg, 400))
      }
      return next()
    } catch (err) {
      return next(err)
    }
  }
}

export function validateObjectIdParam(paramName = 'id') {
  return (req, _res, next) => {
    const val = req.params?.[paramName]
    if (!val || !mongoose.Types.ObjectId.isValid(val)) {
      return next(validationError(`Invalid ${paramName} parameter`, 400))
    }
    return next()
  }
}

export function requireAdminPin(req, _res, next) {
  const pin = req.headers['x-admin-pin']
  if (!pin || String(pin) !== String(env.adminPin)) {
    return next(validationError('Unauthorized: invalid or missing x-admin-pin', 401))
  }
  return next()
}
