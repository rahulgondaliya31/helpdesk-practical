import type { Request, Response } from 'express'
import { UsersService, type UpdateUserRoleInput } from '@/modules/users/users-service.js'
import type { UserRole } from '@/modules/users/user-model.js'

export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  public async list(req: Request, res: Response) {
    const role = req.query.role as UserRole | undefined
    const validRole =
      role === 'employee' || role === 'agent' || role === 'admin' ? role : undefined
    const users = await this.usersService.listUsers(validRole)
    res.json({ data: users })
  }

  public async updateRole(req: Request, res: Response) {
    const id = String(req.params.id)
    const { role } = req.body as UpdateUserRoleInput
    const user = await this.usersService.updateUserRole(id, role)
    res.json({ data: user })
  }
}
