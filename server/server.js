import 'dotenv/config'
import mongoose from 'mongoose'
import { createApp } from './app.js'
import { connectDatabase } from './config/database.js'
import { getEnv } from './config/env.js'

const env = getEnv()
await connectDatabase(env.mongoUri)

const app = createApp()
const server = app.listen(env.port, () => {
  console.log(`Student Management API listening on port ${env.port}.`)
})

function shutdown(signal) {
  console.log(`${signal} received; closing server.`)
  server.close(async () => {
    await mongoose.disconnect()
    process.exit(0)
  })
}

process.on('SIGINT', () => shutdown('SIGINT'))
process.on('SIGTERM', () => shutdown('SIGTERM'))
