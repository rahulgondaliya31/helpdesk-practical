import type { Request, Response } from 'express'
import type { AuthenticatedRequest } from '@/middleware/auth-middleware.js'
import { AuthService } from '@/modules/auth/auth-service.js'
import type { LoginInput, SignupInput } from '@/modules/auth/auth-validation.js'

export class AuthController {
  constructor(private readonly authService: AuthService) {}

  public async signup(req: Request, res: Response) {
    const result = await this.authService.signup(req.body as SignupInput)
    res.status(201).json({ data: result })
  }

  public async login(req: Request, res: Response) {
    const result = await this.authService.login(req.body as LoginInput)
    res.json({ data: result })
  }

  public async me(req: AuthenticatedRequest, res: Response) {
    const userId = req.authUser!.id
    const user = await this.authService.getProfile(userId)
    res.json({ data: user })
  }
}
