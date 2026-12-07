import jwt from 'jsonwebtoken'
import Admin from '../models/Admin.js'
import { getEnv } from '../config/env.js'
import HttpError from '../utils/httpError.js'

export async function requireAdmin(req, res, next) {
  const authorization = req.get('authorization') || ''
  const [scheme, token, ...extra] = authorization.split(' ')
  if (scheme !== 'Bearer' || !token || extra.length) {
    return next(new HttpError(401, 'Authentication is required.'))
  }

  let payload
  try {
    payload = jwt.verify(token, getEnv().jwtSecret)
  } catch (error) {
    if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
      return next(new HttpError(401, 'Your session is invalid or has expired.'))
    }
    return next(error)
  }

  if (!payload.sub) return next(new HttpError(401, 'Your session is invalid or has expired.'))

  const admin = await Admin.findById(payload.sub).select('_id name email tokenVersion')
  if (!admin) return next(new HttpError(401, 'Your administrator account is no longer available.'))
  if ((payload.ver ?? 0) !== (admin.tokenVersion || 0)) {
    return next(new HttpError(401, 'Your session is invalid or has expired.'))
  }

  req.admin = { id: admin.id, name: admin.name, email: admin.email }
  return next()
}
