import bcrypt from 'bcryptjs'
import mongoose from 'mongoose'
import Admin from '../models/Admin.js'
import HttpError from '../utils/httpError.js'
import { recordActivity } from '../utils/recordActivity.js'

export async function listAdmins(req, res) {
  const admins = await Admin.find()
    .select('name email createdAt')
    .sort({ createdAt: 1 })
  res.json({ admins })
}

export async function createAdmin(req, res) {
  const body = req.body
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new HttpError(400, 'A JSON object is required.')
  }
  if (Object.keys(body).some((key) => !['name', 'email', 'password'].includes(key))) {
    throw new HttpError(400, 'Only name, email, and password are allowed.')
  }

  const name = typeof body.name === 'string' ? body.name.trim() : ''
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : ''
  const password = typeof body.password === 'string' ? body.password : ''
  if (name.length < 2 || name.length > 100) {
    throw new HttpError(400, 'Name must be between 2 and 100 characters.')
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
    throw new HttpError(400, 'A valid email address is required.')
  }
  if (password.length < 12 || Buffer.byteLength(password, 'utf8') > 72) {
    throw new HttpError(400, 'Password must be at least 12 characters and no more than 72 UTF-8 bytes.')
  }

  let admin
  try {
    admin = await Admin.create({
      name,
      email,
      passwordHash: await bcrypt.hash(password, 12),
    })
  } catch (error) {
    if (error.code !== 11000) throw error
    throw new HttpError(409, 'An administrator already exists for this email address.')
  }

  await recordActivity(req, {
    action: 'admin.created',
    targetType: 'admin',
    targetId: admin.id,
    summary: `Created administrator account ${admin.email}.`,
  })
  res.status(201).json({
    admin: { id: admin.id, name: admin.name, email: admin.email, createdAt: admin.createdAt },
  })
}

export async function deleteAdmin(req, res) {
  if (!mongoose.isObjectIdOrHexString(req.params.id)) {
    throw new HttpError(400, 'Administrator ID is invalid.')
  }
  if (req.params.id === req.admin.id) {
    throw new HttpError(400, 'You cannot remove your own administrator account.')
  }
  if (await Admin.countDocuments() <= 1) {
    throw new HttpError(409, 'The last administrator account cannot be removed.')
  }
  const admin = await Admin.findByIdAndDelete(req.params.id)
  if (!admin) throw new HttpError(404, 'Administrator was not found.')
  await recordActivity(req, {
    action: 'admin.deleted',
    targetType: 'admin',
    targetId: admin.id,
    summary: `Removed administrator account ${admin.email}.`,
  })
  res.json({ message: 'Administrator account removed.' })
}

export async function changePassword(req, res) {
  const body = req.body
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw new HttpError(400, 'A JSON object is required.')
  }
  if (Object.keys(body).some((key) => !['currentPassword', 'newPassword'].includes(key))) {
    throw new HttpError(400, 'Only currentPassword and newPassword are allowed.')
  }
  const currentPassword = typeof body.currentPassword === 'string' ? body.currentPassword : ''
  const newPassword = typeof body.newPassword === 'string' ? body.newPassword : ''
  if (!currentPassword || newPassword.length < 12 || Buffer.byteLength(newPassword, 'utf8') > 72) {
    throw new HttpError(400, 'Enter your current password and a new password of at least 12 characters and no more than 72 UTF-8 bytes.')
  }

  const admin = await Admin.findById(req.admin.id).select('+passwordHash')
  if (!admin || !(await bcrypt.compare(currentPassword, admin.passwordHash))) {
    throw new HttpError(403, 'Current password is incorrect.')
  }
  if (currentPassword === newPassword) {
    throw new HttpError(400, 'Choose a new password different from your current password.')
  }

  admin.passwordHash = await bcrypt.hash(newPassword, 12)
  admin.tokenVersion = (admin.tokenVersion || 0) + 1
  await admin.save()
  await recordActivity(req, {
    action: 'admin.password_changed',
    targetType: 'admin',
    targetId: admin.id,
    summary: 'Changed administrator password.',
  })
  res.json({ message: 'Password changed. Sign in again with your new password.' })
}
