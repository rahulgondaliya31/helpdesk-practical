import express from 'express'
import cors from 'cors'
import helmet from 'helmet'
import compression from 'compression'
import cookieParser from 'cookie-parser'
import { scopePerRequest } from 'awilix-express'
import container from '@/di/container.js'
import { config } from '@/config/index.js'
import { errorHandler } from '@/middleware/error-middleware.js'
import { apiRouter } from '@/routes.js'

const app = express()

app.use(helmet())
app.disable('x-powered-by')
app.set('trust proxy', 1)

app.use(cors({ origin: config.corsOrigin, credentials: true }))
app.use(scopePerRequest(container))

app.use(express.json({ limit: config.jsonBodyLimit }))
app.use(express.urlencoded({ extended: true, limit: config.jsonBodyLimit }))
app.use(cookieParser())
app.use(compression())


app.use('/api', apiRouter)

app.use(errorHandler)

export default app
