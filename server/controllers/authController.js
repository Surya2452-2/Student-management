import bcrypt from 'bcryptjs'
import jwt from 'jsonwebtoken'
import Admin from '../models/Admin.js'
import { getEnv } from '../config/env.js'
import HttpError from '../utils/httpError.js'

export async function login(req, res) {
  const email = typeof req.body?.email === 'string' ? req.body.email.trim().toLowerCase() : ''
  const password = typeof req.body?.password === 'string' ? req.body.password : ''
  if (!email || !password) throw new HttpError(400, 'Email and password are required.')

  const admin = await Admin.findOne({ email }).select('+passwordHash')
  const passwordMatches = admin
    ? await bcrypt.compare(password, admin.passwordHash)
    : false

  if (!admin || !passwordMatches) {
    throw new HttpError(401, 'Invalid email or password.')
  }

  const env = getEnv()
  const token = jwt.sign(
    { sub: admin.id, ver: admin.tokenVersion || 0 },
    env.jwtSecret,
    { expiresIn: env.jwtExpiresIn },
  )
  res.json({
    token,
    admin: { id: admin.id, name: admin.name, email: admin.email },
  })
}
