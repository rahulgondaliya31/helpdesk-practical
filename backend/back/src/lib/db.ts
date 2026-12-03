import mongoose from 'mongoose'
import { config } from '@/config/index.js'
import { logger } from '@/lib/logger.js'

export async function connectDB(): Promise<void> {
  try {
    await mongoose.connect(config.mongoUri)
    logger.info('MongoDB connected successfully')
  } catch (error) {
    logger.error('MongoDB connection failed', { error: String(error) })
    process.exit(1)
  }
}
