import { createContainer, asClass, InjectionMode } from 'awilix'
import { AuthController } from '@/modules/auth/auth-controller.js'
import { AuthService } from '@/modules/auth/auth-service.js'
import { UsersController } from '@/modules/users/users-controller.js'
import { UsersService } from '@/modules/users/users-service.js'
import { TicketsController } from '@/modules/tickets/tickets-controller.js'
import { TicketsService } from '@/modules/tickets/tickets-service.js'

const container = createContainer({
  injectionMode: InjectionMode.CLASSIC,
})

container.register({
  authController: asClass(AuthController).singleton(),
  authService: asClass(AuthService).singleton(),
  usersController: asClass(UsersController).singleton(),
  usersService: asClass(UsersService).singleton(),
  ticketsController: asClass(TicketsController).singleton(),
  ticketsService: asClass(TicketsService).singleton(),
})

export default container
