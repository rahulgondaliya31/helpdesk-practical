export interface IConfig {
  port: number
  env: string
  jsonBodyLimit: string
  corsOrigin: string
  mongoUri: string
  jwtSecret: string
  jwtExpiresIn: string
}

export const config: IConfig = {
  port: Number(process.env.PORT || '8000'),
  env: process.env.NODE_ENV || 'development',
  jsonBodyLimit: process.env.JSON_BODY_LIMIT || '10mb',
  corsOrigin: process.env.CORS_ORIGIN || '*',
  mongoUri: process.env.MONGO_URI || 'mongodb://localhost:27017/my-api',
  jwtSecret: process.env.JWT_SECRET || 'pulsedesk-dev-secret-change-in-prod',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
}
