import mongoose, { Schema, Document, Types } from 'mongoose'

export type TicketStatus = 'open' | 'in_progress' | 'waiting_on_user' | 'resolved' | 'closed'
export type TicketPriority = 'low' | 'medium' | 'high' | 'urgent'
export type TicketCategory =
  | 'it_access'
  | 'hardware'
  | 'software'
  | 'network'
  | 'hr_payroll'
  | 'other'

export interface ITicketComment {
  _id: Types.ObjectId
  author: Types.ObjectId
  body: string
  createdAt: Date
}

export interface ITicket {
  ticketNumber: string
  title: string
  description: string
  status: TicketStatus
  priority: TicketPriority
  category: TicketCategory
  createdBy: Types.ObjectId
  assignedTo: Types.ObjectId | null
  comments: ITicketComment[]
}

export interface ITicketDocument extends ITicket, Document {
  createdAt: Date
  updatedAt: Date
}

const TicketCommentSchema = new Schema<ITicketComment>(
  {
    author: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    body: { type: String, required: true, trim: true },
  },
  { timestamps: { createdAt: true, updatedAt: false } }
)

const TicketSchema = new Schema<ITicketDocument>(
  {
    ticketNumber: { type: String, required: true, unique: true, index: true },
    title: { type: String, required: true, trim: true },
    description: { type: String, required: true, trim: true },
    status: {
      type: String,
      enum: ['open', 'in_progress', 'waiting_on_user', 'resolved', 'closed'],
      default: 'open',
      index: true,
    },
    priority: {
      type: String,
      enum: ['low', 'medium', 'high', 'urgent'],
      default: 'medium',
      index: true,
    },
    category: {
      type: String,
      enum: ['it_access', 'hardware', 'software', 'network', 'hr_payroll', 'other'],
      default: 'other',
      index: true,
    },
    createdBy: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    assignedTo: { type: Schema.Types.ObjectId, ref: 'User', default: null, index: true },
    comments: { type: [TicketCommentSchema], default: [] },
  },
  { timestamps: true }
)

TicketSchema.index({ title: 'text', description: 'text', ticketNumber: 'text' })

export const Ticket = mongoose.model<ITicketDocument>('Ticket', TicketSchema)
