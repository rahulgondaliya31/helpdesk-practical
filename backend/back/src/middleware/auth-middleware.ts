import type { NextFunction, Request, Response } from 'express'
import jwt from 'jsonwebtoken'
import { config } from '@/config/index.js'
import { AppError } from '@/middleware/error-middleware.js'
import type { UserRole } from '@/modules/users/user-model.js'

export interface AuthTokenPayload {
  sub: string
  email: string
  role: UserRole
}

export interface AuthenticatedRequest extends Request {
  authUser?: {
    id: string
    email: string
    role: UserRole
  }
}

export function requireAuth(req: AuthenticatedRequest, _res: Response, next: NextFunction) {
  const header = req.headers.authorization
  if (!header || !header.startsWith('Bearer ')) {
    throw new AppError(401, 'Authentication required')
  }

  const token = header.slice('Bearer '.length).trim()
  if (!token) {
    throw new AppError(401, 'Authentication required')
  }

  try {
    const decoded = jwt.verify(token, config.jwtSecret) as AuthTokenPayload
    req.authUser = {
      id: decoded.sub,
      email: decoded.email,
      role: decoded.role,
    }
    next()
  } catch {
    throw new AppError(401, 'Invalid or expired token')
  }
}

export function requireRoles(...roles: UserRole[]) {
  return (req: AuthenticatedRequest, _res: Response, next: NextFunction) => {
    if (!req.authUser) {
      throw new AppError(401, 'Authentication required')
    }
    if (!roles.includes(req.authUser.role)) {
      throw new AppError(403, 'Insufficient permissions for this action')
    }
    next()
  }
}
