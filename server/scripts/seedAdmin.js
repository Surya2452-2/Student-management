import 'dotenv/config'
import bcrypt from 'bcryptjs'
import mongoose from 'mongoose'
import { connectDatabase } from '../config/database.js'
import { getEnv } from '../config/env.js'
import Admin from '../models/Admin.js'

const env = getEnv()
const name = process.env.ADMIN_NAME?.trim()
const email = process.env.ADMIN_EMAIL?.trim().toLowerCase()
const password = process.env.ADMIN_PASSWORD

if (!name || !email || !password) {
  throw new Error('ADMIN_NAME, ADMIN_EMAIL, and ADMIN_PASSWORD must be set before seeding.')
}
if (password.length < 12 || Buffer.byteLength(password, 'utf8') > 72) {
  throw new Error('ADMIN_PASSWORD must be at least 12 characters and no more than 72 UTF-8 bytes.')
}

await connectDatabase(env.mongoUri)
try {
  const existing = await Admin.findOne({ email }).select('_id')
  if (existing) throw new Error(`An administrator already exists for ${email}.`)

  const passwordHash = await bcrypt.hash(password, 12)
  await Admin.create({ name, email, passwordHash })
  console.log(`Administrator ${email} created.`)
} finally {
  await mongoose.disconnect()
}
