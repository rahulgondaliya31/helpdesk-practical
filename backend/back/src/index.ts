import type { Server } from 'http'
import app from '@/app.js'
import { config } from '@/config/index.js'
import { logger } from '@/lib/logger.js'
import { connectDB } from '@/lib/db.js'
import { seedDatabase } from '@/lib/seed.js'
import { initSocket } from '@/lib/socket.js'

let server: Server | undefined
let isShuttingDown = false

const shutdown = async (exitCode: number): Promise<void> => {
  if (isShuttingDown) return
  isShuttingDown = true

  logger.info('Shutting down gracefully...')

  if (server) {
    await new Promise<void>((resolve) => {
      server?.close(() => {
        logger.info('HTTP server closed.')
        resolve()
      })
    })
  }

  process.exit(exitCode)
}

process.on('uncaughtException', (err) => {
  logger.error('Uncaught Exception', { error: err.message, stack: err.stack })
  void shutdown(1)
})

process.on('unhandledRejection', (reason) => {
  logger.error('Unhandled Rejection', { reason: String(reason) })
  void shutdown(1)
})

process.once('SIGTERM', () => void shutdown(0))
process.once('SIGINT', () => void shutdown(0))

await connectDB()
await seedDatabase()

const httpServer = app.listen(config.port, () => {
  logger.info('Server running', { port: config.port, env: config.env })
})

server = httpServer

initSocket(httpServer)
