import { Router } from 'express'
import { rateLimit } from 'express-rate-limit'
import { login } from '../controllers/authController.js'
import { changePassword } from '../controllers/adminController.js'
import { requireAdmin } from '../middleware/requireAdmin.js'

const router = Router()
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: 'draft-8',
  legacyHeaders: false,
  handler: (req, res) => res.status(429).json({ message: 'Too many login attempts. Try again later.' }),
})

function limitLoginAttempts(req, res, next) {
  if (process.env.NODE_ENV === 'development' || process.env.NODE_ENV === 'test') {
    return next()
  }
  return loginLimiter(req, res, next)
}

router.post('/login', limitLoginAttempts, login)
router.patch('/password', requireAdmin, changePassword)

export default router
