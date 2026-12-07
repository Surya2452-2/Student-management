import cors from 'cors'
import express from 'express'
import helmet from 'helmet'
import { getEnv } from './config/env.js'
import authRoutes from './routes/authRoutes.js'
import adminRoutes from './routes/adminRoutes.js'
import activityRoutes from './routes/activityRoutes.js'
import dashboardRoutes from './routes/dashboardRoutes.js'
import createCatalogRouter from './routes/catalogRoutes.js'
import studentRoutes from './routes/studentRoutes.js'
import HttpError from './utils/httpError.js'
import mongoose from 'mongoose'

export function createApp() {
  const app = express()
  const { clientOrigin } = getEnv()

  app.disable('x-powered-by')
  app.use(helmet())
  app.use(cors({
    origin(origin, callback) {
      if (!origin || clientOrigin.includes(origin)) return callback(null, true)
      return callback(new HttpError(403, 'This origin is not allowed.'))
    },
  }))
  app.use(express.json({ limit: '3mb' }))

  app.get('/api/health', (req, res) => {
    const connected = mongoose.connection.readyState === 1
    res.status(connected ? 200 : 503).json({
      status: connected ? 'ok' : 'unavailable',
      database: connected ? 'connected' : 'disconnected',
    })
  })
  app.use('/api/auth', authRoutes)
  app.use('/api/admins', adminRoutes)
  app.use('/api/activity', activityRoutes)
  app.use('/api/students', studentRoutes)
  app.use('/api/dashboard', dashboardRoutes)
  app.use('/api/courses', createCatalogRouter('courses'))
  app.use('/api/departments', createCatalogRouter('departments'))
  app.use((req, res, next) => next(new HttpError(404, 'Route was not found.')))

  app.use((error, req, res, next) => {
    if (res.headersSent) return next(error)

    let status = error.status || 500
    let message = status === 500 ? 'An unexpected server error occurred.' : error.message
    if (error.type === 'entity.parse.failed') {
      status = 400
      message = 'Request body must contain valid JSON.'
    } else if (error.type === 'entity.too.large') {
      status = 413
      message = 'Request body is too large.'
    } else if (error.name === 'ValidationError' || error.name === 'CastError') {
      status = 400
      message = error.message
    } else if (error.code === 11000) {
      status = 409
      const field = Object.keys(error.keyPattern || {})[0]
      message = field === 'studentId' ? 'Student ID is already in use.' : 'Email address is already in use.'
    }

    if (status === 500) console.error(error)
    res.status(status).json({ message })
  })

  return app
}
