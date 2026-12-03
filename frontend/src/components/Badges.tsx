import {
  CATEGORY_LABELS,
  PRIORITY_LABELS,
  STATUS_LABELS,
  type TicketCategory,
  type TicketPriority,
  type TicketStatus,
  type UserRole,
} from '../types/ticket'

const STATUS_CLASSES: Record<TicketStatus, string> = {
  open: 'bg-blue-100 text-blue-700',
  in_progress: 'bg-amber-100 text-amber-800',
  waiting_on_user: 'bg-purple-100 text-purple-700',
  resolved: 'bg-emerald-100 text-emerald-700',
  closed: 'bg-slate-200 text-slate-700',
}

const PRIORITY_CLASSES: Record<TicketPriority, string> = {
  low: 'bg-slate-100 text-slate-600',
  medium: 'bg-sky-100 text-sky-700',
  high: 'bg-orange-100 text-orange-700',
  urgent: 'bg-rose-100 text-rose-700',
}

const ROLE_CLASSES: Record<UserRole, string> = {
  admin: 'bg-fuchsia-100 text-fuchsia-800',
  agent: 'bg-indigo-100 text-indigo-800',
  employee: 'bg-slate-100 text-slate-600',
}

const BASE_BADGE =
  'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-semibold leading-5'

export function StatusBadge({ status }: { status: TicketStatus }) {
  return <span className={`${BASE_BADGE} ${STATUS_CLASSES[status]}`}>{STATUS_LABELS[status]}</span>
}

export function PriorityBadge({ priority }: { priority: TicketPriority }) {
  return (
    <span className={`${BASE_BADGE} ${PRIORITY_CLASSES[priority]}`}>
      {PRIORITY_LABELS[priority]}
    </span>
  )
}

export function CategoryBadge({ category }: { category: TicketCategory }) {
  return (
    <span className={`${BASE_BADGE} bg-slate-100 text-slate-600`}>
      {CATEGORY_LABELS[category]}
    </span>
  )
}

export function RoleBadge({ role }: { role: UserRole }) {
  const label = role === 'admin' ? 'Admin' : role === 'agent' ? 'Support Agent' : 'Employee'
  return <span className={`${BASE_BADGE} ${ROLE_CLASSES[role]}`}>{label}</span>
}

export function formatRelativeTime(isoDate: string): string {
  const date = new Date(isoDate)
  const diffMs = Date.now() - date.getTime()
  const mins = Math.floor(diffMs / 60000)
  if (mins < 1) return 'just now'
  if (mins < 60) return `${mins}m ago`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  if (days < 7) return `${days}d ago`
  return date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
}
