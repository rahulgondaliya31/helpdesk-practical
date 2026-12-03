export type UserRole = 'employee' | 'agent' | 'admin'

export interface User {
  _id: string
  name: string
  email: string
  role: UserRole
  department?: string
}

export interface AuthResponse {
  token: string
  user: User
}

export type TicketStatus = 'open' | 'in_progress' | 'waiting_on_user' | 'resolved' | 'closed'
export type TicketPriority = 'low' | 'medium' | 'high' | 'urgent'
export type TicketCategory =
  | 'it_access'
  | 'hardware'
  | 'software'
  | 'network'
  | 'hr_payroll'
  | 'other'

export interface TicketComment {
  _id: string
  author: User
  body: string
  createdAt: string
}

export interface Ticket {
  _id: string
  ticketNumber: string
  title: string
  description: string
  status: TicketStatus
  priority: TicketPriority
  category: TicketCategory
  createdBy: User
  assignedTo: User | null
  comments: TicketComment[]
  createdAt: string
  updatedAt: string
}

export interface TicketStats {
  total: number
  unassigned: number
  byStatus: Record<TicketStatus, number>
}

export interface TicketFilters {
  search: string
  status: TicketStatus | 'all'
  priority: TicketPriority | 'all'
  category: TicketCategory | 'all'
  view: 'all' | 'my_tickets' | 'assigned_to_me' | 'unassigned'
  sortBy: 'newest' | 'oldest' | 'priority'
}

export const STATUS_LABELS: Record<TicketStatus, string> = {
  open: 'Open',
  in_progress: 'In Progress',
  waiting_on_user: 'Waiting on User',
  resolved: 'Resolved',
  closed: 'Closed',
}

export const PRIORITY_LABELS: Record<TicketPriority, string> = {
  low: 'Low',
  medium: 'Medium',
  high: 'High',
  urgent: 'Urgent',
}

export const CATEGORY_LABELS: Record<TicketCategory, string> = {
  it_access: 'IT & Access',
  hardware: 'Hardware',
  software: 'Software',
  network: 'Network & VPN',
  hr_payroll: 'HR & Payroll',
  other: 'Other',
}
