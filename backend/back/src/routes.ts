import { Router } from 'express'
import container from '@/di/container.js'
import { requireAuth, requireRoles } from '@/middleware/auth-middleware.js'
import { validateBody } from '@/middleware/error-middleware.js'
import { AuthController } from '@/modules/auth/auth-controller.js'
import { loginSchema, signupSchema } from '@/modules/auth/auth-validation.js'
import { UsersController } from '@/modules/users/users-controller.js'
import { updateUserRoleSchema } from '@/modules/users/users-service.js'
import { TicketsController } from '@/modules/tickets/tickets-controller.js'
import {
  addCommentSchema,
  createTicketSchema,
  updateTicketSchema,
} from '@/modules/tickets/tickets-validation.js'

const apiRouter = Router()

const authController = container.resolve<AuthController>('authController')
const usersController = container.resolve<UsersController>('usersController')
const ticketsController = container.resolve<TicketsController>('ticketsController')

apiRouter.get('/health', (_req, res) => {
  res.json({ status: 'ok' })
})

// Auth routes
apiRouter.post('/auth/signup', validateBody(signupSchema), authController.signup.bind(authController))
apiRouter.post('/auth/login', validateBody(loginSchema), authController.login.bind(authController))
apiRouter.get('/auth/me', requireAuth, authController.me.bind(authController))

// Users routes (authenticated)
apiRouter.get('/users', requireAuth, usersController.list.bind(usersController))
apiRouter.patch(
  '/users/:id/role',
  requireAuth,
  requireRoles('admin'),
  validateBody(updateUserRoleSchema),
  usersController.updateRole.bind(usersController)
)

// Tickets routes (authenticated)
apiRouter.get('/tickets/stats', requireAuth, ticketsController.stats.bind(ticketsController))
apiRouter.get('/tickets', requireAuth, ticketsController.list.bind(ticketsController))
apiRouter.get('/tickets/:id', requireAuth, ticketsController.getById.bind(ticketsController))
apiRouter.post(
  '/tickets',
  requireAuth,
  validateBody(createTicketSchema),
  ticketsController.create.bind(ticketsController)
)
apiRouter.patch(
  '/tickets/:id',
  requireAuth,
  requireRoles('agent', 'admin'),
  validateBody(updateTicketSchema),
  ticketsController.update.bind(ticketsController)
)
apiRouter.post(
  '/tickets/:id/comments',
  requireAuth,
  validateBody(addCommentSchema),
  ticketsController.addComment.bind(ticketsController)
)
apiRouter.delete('/tickets/:id', requireAuth, ticketsController.remove.bind(ticketsController))

export { apiRouter }
