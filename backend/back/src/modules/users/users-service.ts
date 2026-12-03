import { z } from 'zod'
import { logger } from '@/lib/logger.js'
import { AppError } from '@/middleware/error-middleware.js'
import { User, type UserRole } from '@/modules/users/user-model.js'

export const updateUserRoleSchema = z.object({
  role: z.enum(['employee', 'agent', 'admin']),
})

export type UpdateUserRoleInput = z.infer<typeof updateUserRoleSchema>

export class UsersService {
  public async listUsers(role?: UserRole) {
    logger.info('Listing users', { role })
    const filter = role ? { role } : {}
    return await User.find(filter, { password: 0 }).sort({ role: 1, name: 1 })
  }

  public async updateUserRole(userId: string, role: UserRole) {
    const user = await User.findByIdAndUpdate(
      userId,
      { role },
      { new: true, select: '-password' }
    )
    if (!user) {
      throw new AppError(404, 'User not found')
    }
    return user
  }
}
