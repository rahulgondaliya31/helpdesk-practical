import { Server as SocketServer } from 'socket.io'
import type { Server } from 'http'
import jwt from 'jsonwebtoken'
import { config } from '@/config/index.js'
import { logger } from '@/lib/logger.js'
import type { AuthTokenPayload } from '@/middleware/auth-middleware.js'

let io: SocketServer | undefined

export function initSocket(server: Server): SocketServer {
  io = new SocketServer(server, {
    cors: {
      origin: config.corsOrigin,
      credentials: true,
    },
  })

  io.use((socket, next) => {
    const token =
      typeof socket.handshake.auth?.token === 'string'
        ? socket.handshake.auth.token
        : undefined

    if (!token) {
      return next(new Error('Authentication required'))
    }

    try {
      const decoded = jwt.verify(token, config.jwtSecret) as AuthTokenPayload
      socket.data.user = {
        id: decoded.sub,
        email: decoded.email,
        role: decoded.role,
      }
      next()
    } catch {
      next(new Error('Invalid or expired token'))
    }
  })

  io.on('connection', (socket) => {
    const user = socket.data.user as { id: string; email: string; role: string } | undefined
    if (user) {
      void socket.join(`user:${user.id}`)
      void socket.join(`role:${user.role}`)
      logger.info('Socket client connected', { socketId: socket.id, userId: user.id, role: user.role })
    }

    socket.on('disconnect', () => {
      logger.info('Socket client disconnected', { socketId: socket.id })
    })
  })

  return io
}

export function getIO(): SocketServer {
  if (!io) throw new Error('Socket.io not initialized')
  return io
}

export function emitTicketEvent(
  event: 'ticket:created' | 'ticket:updated' | 'ticket:commented' | 'ticket:deleted',
  payload: unknown,
  creatorId?: string
): void {
  if (!io) return
  const target = io.to('role:agent').to('role:admin')
  if (creatorId) {
    target.to(`user:${creatorId}`).emit(event, payload)
  } else {
    target.emit(event, payload)
  }
}
