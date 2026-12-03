import mongoose, { type FilterQuery } from 'mongoose'
import { logger } from '@/lib/logger.js'
import { emitTicketEvent } from '@/lib/socket.js'
import { AppError } from '@/middleware/error-middleware.js'
import { User } from '@/modules/users/user-model.js'
import {
  Ticket,
  type ITicketDocument,
  type TicketCategory,
  type TicketPriority,
  type TicketStatus,
} from '@/modules/tickets/ticket-model.js'
import type {
  AddCommentInput,
  CreateTicketInput,
  UpdateTicketInput,
} from '@/modules/tickets/tickets-validation.js'

export interface TicketListFilters {
  search?: string
  status?: TicketStatus
  priority?: TicketPriority
  category?: TicketCategory
  createdBy?: string
  assignedTo?: string // userId or 'unassigned'
  sortBy?: 'newest' | 'oldest' | 'priority'
}

const POPULATE_FIELDS = [
  { path: 'createdBy', select: 'name email role department' },
  { path: 'assignedTo', select: 'name email role department' },
  { path: 'comments.author', select: 'name email role department' },
]

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

export class TicketsService {
  private async generateTicketNumber(): Promise<string> {
    const existing = await Ticket.find({}, { ticketNumber: 1 }).lean()
    let maxNum = 1000

    for (const item of existing) {
      const match = /TKT-(\d+)/.exec(item.ticketNumber)
      if (match) {
        const num = Number(match[1])
        if (num > maxNum) {
          maxNum = num
        }
      }
    }

    return `TKT-${maxNum + 1}`
  }

  public async listTickets(filters: TicketListFilters) {
    const query: FilterQuery<ITicketDocument> = {}

    if (filters.status) {
      query.status = filters.status
    }
    if (filters.priority) {
      query.priority = filters.priority
    }
    if (filters.category) {
      query.category = filters.category
    }
    if (filters.createdBy && mongoose.isValidObjectId(filters.createdBy)) {
      query.createdBy = filters.createdBy
    }
    if (filters.assignedTo) {
      if (filters.assignedTo === 'unassigned') {
        query.assignedTo = null
      } else if (mongoose.isValidObjectId(filters.assignedTo)) {
        query.assignedTo = filters.assignedTo
      }
    }
    if (filters.search && filters.search.trim()) {
      const regex = new RegExp(escapeRegex(filters.search.trim()), 'i')
      query.$or = [{ ticketNumber: regex }, { title: regex }, { description: regex }]
    }

    let tickets = await Ticket.find(query)
      .populate(POPULATE_FIELDS)
      .sort(filters.sortBy === 'oldest' ? { createdAt: 1 } : { createdAt: -1 })

    if (filters.sortBy === 'priority') {
      const rank: Record<TicketPriority, number> = {
        urgent: 0,
        high: 1,
        medium: 2,
        low: 3,
      }
      tickets = tickets.sort(
        (a, b) => rank[a.priority] - rank[b.priority] || b.createdAt.getTime() - a.createdAt.getTime()
      )
    }

    return tickets
  }

  public async getStats(createdBy?: string) {
    const matchFilter: FilterQuery<ITicketDocument> =
      createdBy && mongoose.isValidObjectId(createdBy)
        ? { createdBy: new mongoose.Types.ObjectId(createdBy) }
        : {}

    const [statusCounts, unassignedCount, totalCount] = await Promise.all([
      Ticket.aggregate<{ _id: TicketStatus; count: number }>([
        { $match: matchFilter },
        { $group: { _id: '$status', count: { $sum: 1 } } },
      ]),
      Ticket.countDocuments({
        ...matchFilter,
        assignedTo: null,
        status: { $nin: ['resolved', 'closed'] },
      }),
      Ticket.countDocuments(matchFilter),
    ])

    const byStatus: Record<TicketStatus, number> = {
      open: 0,
      in_progress: 0,
      waiting_on_user: 0,
      resolved: 0,
      closed: 0,
    }

    for (const item of statusCounts) {
      if (item._id in byStatus) {
        byStatus[item._id] = item.count
      }
    }

    return {
      total: totalCount,
      unassigned: unassignedCount,
      byStatus,
    }
  }

  public async getTicketById(id: string) {
    if (!mongoose.isValidObjectId(id)) {
      throw new AppError(400, 'Invalid ticket ID')
    }
    const ticket = await Ticket.findById(id).populate(POPULATE_FIELDS)
    if (!ticket) {
      throw new AppError(404, 'Ticket not found')
    }
    return ticket
  }

  public async createTicket(input: CreateTicketInput, createdById: string) {
    const creator = await User.findById(createdById)
    if (!creator) {
      throw new AppError(404, 'Creator user not found')
    }

    const ticketNumber = await this.generateTicketNumber()
    const created = await Ticket.create({
      ticketNumber,
      title: input.title,
      description: input.description,
      priority: input.priority,
      category: input.category,
      createdBy: creator._id,
      status: 'open',
      assignedTo: null,
      comments: [],
    })

    const populated = await Ticket.findById(created._id).populate(POPULATE_FIELDS)
    logger.info('Ticket created', { ticketNumber, createdBy: creator.email })
    emitTicketEvent('ticket:created', populated, String(creator._id))
    return populated
  }

  public async updateTicket(id: string, input: UpdateTicketInput, actorId: string) {
    if (!mongoose.isValidObjectId(id)) {
      throw new AppError(400, 'Invalid ticket ID')
    }

    const [ticket, actor] = await Promise.all([Ticket.findById(id), User.findById(actorId)])
    if (!ticket) {
      throw new AppError(404, 'Ticket not found')
    }
    if (!actor) {
      throw new AppError(404, 'Actor user not found')
    }
    if (actor.role !== 'agent' && actor.role !== 'admin') {
      throw new AppError(403, 'Only support agents or admins can assign or update ticket status')
    }

    if (input.assignedTo !== undefined) {
      if (input.assignedTo === null) {
        ticket.assignedTo = null
      } else {
        const assignee = await User.findById(input.assignedTo)
        if (!assignee) {
          throw new AppError(404, 'Assignee user not found')
        }
        if (assignee.role !== 'agent' && assignee.role !== 'admin') {
          throw new AppError(400, 'Tickets can only be assigned to support agents or admins')
        }
        ticket.assignedTo = assignee._id
        if (ticket.status === 'open' && input.status === undefined) {
          ticket.status = 'in_progress'
        }
      }
    }

    if (input.status !== undefined) {
      ticket.status = input.status
    }
    if (input.priority !== undefined) {
      ticket.priority = input.priority
    }
    if (input.category !== undefined) {
      ticket.category = input.category
    }

    await ticket.save()
    const populated = await Ticket.findById(ticket._id).populate(POPULATE_FIELDS)
    logger.info('Ticket updated', { ticketNumber: ticket.ticketNumber, status: ticket.status })
    emitTicketEvent('ticket:updated', populated, String(ticket.createdBy))
    return populated
  }

  public async addComment(id: string, input: AddCommentInput, authorId: string) {
    if (!mongoose.isValidObjectId(id)) {
      throw new AppError(400, 'Invalid ticket ID')
    }

    const [ticket, author] = await Promise.all([Ticket.findById(id), User.findById(authorId)])

    if (!ticket) {
      throw new AppError(404, 'Ticket not found')
    }
    if (!author) {
      throw new AppError(404, 'Author user not found')
    }
    if (author.role === 'employee' && String(ticket.createdBy) !== String(author._id)) {
      throw new AppError(403, 'Employees can only comment on their own tickets')
    }

    ticket.comments.push({
      _id: new mongoose.Types.ObjectId(),
      author: author._id,
      body: input.body,
      createdAt: new Date(),
    })

    await ticket.save()
    const populated = await Ticket.findById(ticket._id).populate(POPULATE_FIELDS)
    logger.info('Comment added to ticket', { ticketNumber: ticket.ticketNumber, author: author.email })
    emitTicketEvent('ticket:commented', populated, String(ticket.createdBy))
    return populated
  }

  public async deleteTicket(id: string, actorId: string) {
    if (!mongoose.isValidObjectId(id)) {
      throw new AppError(400, 'Invalid ticket ID')
    }

    const ticket = await Ticket.findById(id)
    if (!ticket) {
      throw new AppError(404, 'Ticket not found')
    }

    if (String(ticket.createdBy) !== actorId) {
      throw new AppError(403, 'Only the ticket owner can delete this ticket')
    }

    if (ticket.status !== 'open') {
      throw new AppError(400, 'Only open tickets can be deleted')
    }

    await ticket.deleteOne()
    logger.info('Ticket deleted', { ticketNumber: ticket.ticketNumber, deletedBy: actorId })
    emitTicketEvent(
      'ticket:deleted',
      { ticketId: String(ticket._id), ticketNumber: ticket.ticketNumber },
      String(ticket.createdBy)
    )
    return { ticketId: String(ticket._id), ticketNumber: ticket.ticketNumber }
  }
}
