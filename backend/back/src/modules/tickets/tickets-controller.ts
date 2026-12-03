import type { Response } from 'express'
import type { AuthenticatedRequest } from '@/middleware/auth-middleware.js'
import { AppError } from '@/middleware/error-middleware.js'
import { TicketsService } from '@/modules/tickets/tickets-service.js'
import type {
  TicketCategory,
  TicketPriority,
  TicketStatus,
} from '@/modules/tickets/ticket-model.js'
import type {
  AddCommentInput,
  CreateTicketInput,
  UpdateTicketInput,
} from '@/modules/tickets/tickets-validation.js'

export class TicketsController {
  constructor(private readonly ticketsService: TicketsService) {}

  public async list(req: AuthenticatedRequest, res: Response) {
    const { search, status, priority, category, createdBy, assignedTo, sortBy } = req.query
    const authUser = req.authUser!

    const scopedCreatedBy =
      authUser.role === 'employee'
        ? authUser.id
        : typeof createdBy === 'string' && createdBy !== 'all'
          ? createdBy
          : undefined

    const tickets = await this.ticketsService.listTickets({
      search: typeof search === 'string' ? search : undefined,
      status: typeof status === 'string' && status !== 'all' ? (status as TicketStatus) : undefined,
      priority:
        typeof priority === 'string' && priority !== 'all'
          ? (priority as TicketPriority)
          : undefined,
      category:
        typeof category === 'string' && category !== 'all'
          ? (category as TicketCategory)
          : undefined,
      createdBy: scopedCreatedBy,
      assignedTo: typeof assignedTo === 'string' && assignedTo !== 'all' ? assignedTo : undefined,
      sortBy:
        sortBy === 'oldest' || sortBy === 'priority' || sortBy === 'newest' ? sortBy : 'newest',
    })

    res.json({ data: tickets })
  }

  public async stats(req: AuthenticatedRequest, res: Response) {
    const authUser = req.authUser!
    const createdBy = authUser.role === 'employee' ? authUser.id : undefined
    const stats = await this.ticketsService.getStats(createdBy)
    res.json({ data: stats })
  }

  public async getById(req: AuthenticatedRequest, res: Response) {
    const id = String(req.params.id)
    const ticket = await this.ticketsService.getTicketById(id)
    const authUser = req.authUser!

    const creatorId =
      typeof ticket.createdBy === 'object' && ticket.createdBy !== null && '_id' in ticket.createdBy
        ? String((ticket.createdBy as { _id: unknown })._id)
        : String(ticket.createdBy)

    if (authUser.role === 'employee' && creatorId !== authUser.id) {
      throw new AppError(403, 'You can only view your own tickets')
    }

    res.json({ data: ticket })
  }

  public async create(req: AuthenticatedRequest, res: Response) {
    const ticket = await this.ticketsService.createTicket(
      req.body as CreateTicketInput,
      req.authUser!.id
    )
    res.status(201).json({ data: ticket })
  }

  public async update(req: AuthenticatedRequest, res: Response) {
    const id = String(req.params.id)
    const ticket = await this.ticketsService.updateTicket(
      id,
      req.body as UpdateTicketInput,
      req.authUser!.id
    )
    res.json({ data: ticket })
  }

  public async addComment(req: AuthenticatedRequest, res: Response) {
    const id = String(req.params.id)
    const ticket = await this.ticketsService.addComment(
      id,
      req.body as AddCommentInput,
      req.authUser!.id
    )
    res.status(201).json({ data: ticket })
  }

  public async remove(req: AuthenticatedRequest, res: Response) {
    const id = String(req.params.id)
    const result = await this.ticketsService.deleteTicket(id, req.authUser!.id)
    res.json({ data: result })
  }
}
