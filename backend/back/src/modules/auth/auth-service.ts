import bcrypt from 'bcryptjs'
import jwt, { type SignOptions } from 'jsonwebtoken'
import { config } from '@/config/index.js'
import { logger } from '@/lib/logger.js'
import { AppError } from '@/middleware/error-middleware.js'
import type { AuthTokenPayload } from '@/middleware/auth-middleware.js'
import { User, type IUserDocument } from '@/modules/users/user-model.js'
import type { LoginInput, SignupInput } from '@/modules/auth/auth-validation.js'

function sanitizeUser(user: IUserDocument) {
  const obj = user.toObject()
  delete (obj as { password?: string }).password
  return obj
}

function signToken(user: IUserDocument): string {
  const payload: AuthTokenPayload = {
    sub: String(user._id),
    email: user.email,
    role: user.role,
  }
  const options: SignOptions = {
    expiresIn: config.jwtExpiresIn as SignOptions['expiresIn'],
  }
  return jwt.sign(payload, config.jwtSecret, options)
}

export class AuthService {
  public async signup(input: SignupInput) {
    const email = input.email.toLowerCase()
    const existing = await User.findOne({ email })
    if (existing) {
      throw new AppError(409, 'An account with this email already exists')
    }

    const hashedPassword = await bcrypt.hash(input.password, 10)
    const user = await User.create({
      name: input.name,
      email,
      password: hashedPassword,
      role: 'employee',
      department: input.department,
    })

    const token = signToken(user)
    logger.info('User signed up', { email: user.email, role: user.role })

    return {
      token,
      user: sanitizeUser(user),
    }
  }

  public async login(input: LoginInput) {
    const email = input.email.toLowerCase()
    const user = await User.findOne({ email }).select('+password')
    if (!user || !user.password) {
      throw new AppError(401, 'Invalid email or password')
    }

    const isMatch = await bcrypt.compare(input.password, user.password)
    if (!isMatch) {
      throw new AppError(401, 'Invalid email or password')
    }

    const token = signToken(user)
    logger.info('User logged in', { email: user.email, role: user.role })

    return {
      token,
      user: sanitizeUser(user),
    }
  }

  public async getProfile(userId: string) {
    const user = await User.findById(userId).select('-password')
    if (!user) {
      throw new AppError(404, 'User not found')
    }
    return user
  }
}
