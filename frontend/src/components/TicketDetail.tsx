import { useState, type FormEvent } from 'react'
import {
  PRIORITY_LABELS,
  STATUS_LABELS,
  type Ticket,
  type TicketPriority,
  type TicketStatus,
  type User,
} from '../types/ticket'
import {
  CategoryBadge,
  PriorityBadge,
  RoleBadge,
  StatusBadge,
  formatRelativeTime,
} from './Badges'

interface TicketDetailProps {
  ticket: Ticket
  currentUser: User
  agents: User[]
  onUpdateTicket: (
    ticketId: string,
    patch: {
      status?: TicketStatus
      priority?: TicketPriority
      assignedTo?: string | null
    }
  ) => Promise<void>
  onAddComment: (ticketId: string, body: string) => Promise<void>
  onDeleteTicket: (ticketId: string) => Promise<void>
}

export function TicketDetail({
  ticket,
  currentUser,
  agents,
  onUpdateTicket,
  onAddComment,
  onDeleteTicket,
}: TicketDetailProps) {
  const [commentBody, setCommentBody] = useState('')
  const [postingComment, setPostingComment] = useState(false)
  const [updatingField, setUpdatingField] = useState(false)
  const [confirmingDelete, setConfirmingDelete] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [actionError, setActionError] = useState<string | null>(null)

  const isAgent = currentUser.role === 'agent' || currentUser.role === 'admin'
  const isOwner = ticket.createdBy._id === currentUser._id
  const canDelete = isOwner && ticket.status === 'open'
  const isAssignedToMe = ticket.assignedTo?._id === currentUser._id

  const handleUpdate = async (patch: {
    status?: TicketStatus
    priority?: TicketPriority
    assignedTo?: string | null
  }) => {
    setActionError(null)
    setUpdatingField(true)
    try {
      await onUpdateTicket(ticket._id, patch)
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to update ticket')
    } finally {
      setUpdatingField(false)
    }
  }

  const handleCommentSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (!commentBody.trim()) return
    setActionError(null)
    setPostingComment(true)
    try {
      await onAddComment(ticket._id, commentBody.trim())
      setCommentBody('')
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to post comment')
    } finally {
      setPostingComment(false)
    }
  }

  const handleDelete = async () => {
    setActionError(null)
    setDeleting(true)
    try {
      await onDeleteTicket(ticket._id)
      setConfirmingDelete(false)
    } catch (err) {
      setActionError(err instanceof Error ? err.message : 'Failed to delete ticket')
    } finally {
      setDeleting(false)
    }
  }

  const selectClass =
    'rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-sm text-slate-900 outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-500/20 disabled:opacity-60'

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-2.5 border-b border-slate-200 pb-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-xs font-semibold text-slate-500">
              {ticket.ticketNumber}
            </span>
            <StatusBadge status={ticket.status} />
            <PriorityBadge priority={ticket.priority} />
            <CategoryBadge category={ticket.category} />
          </div>

          {canDelete && (
            <div className="flex items-center gap-2">
              {!confirmingDelete ? (
                <button
                  type="button"
                  className="cursor-pointer rounded-md border border-rose-200 bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700 transition hover:bg-rose-100"
                  onClick={() => setConfirmingDelete(true)}
                >
                  Delete Ticket
                </button>
              ) : (
                <>
                  <button
                    type="button"
                    disabled={deleting}
                    className="cursor-pointer rounded-md bg-rose-600 px-2.5 py-1 text-xs font-semibold text-white transition hover:bg-rose-700 disabled:opacity-60"
                    onClick={handleDelete}
                  >
                    {deleting ? 'Deleting...' : 'Confirm Delete'}
                  </button>
                  <button
                    type="button"
                    disabled={deleting}
                    className="cursor-pointer rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 transition hover:bg-slate-100"
                    onClick={() => setConfirmingDelete(false)}
                  >
                    Cancel
                  </button>
                </>
              )}
            </div>
          )}
        </div>
        <h2 className="text-xl font-bold leading-snug text-slate-900">{ticket.title}</h2>
        <div className="flex flex-wrap gap-2 text-xs text-slate-600">
          <span>
            Raised by <strong className="text-slate-900">{ticket.createdBy.name}</strong>
            {ticket.createdBy.department ? ` (${ticket.createdBy.department})` : ''}
          </span>
          <span>•</span>
          <span>Created {formatRelativeTime(ticket.createdAt)}</span>
          <span>•</span>
          <span>
            Assignee:{' '}
            <strong className="text-slate-900">
              {ticket.assignedTo ? ticket.assignedTo.name : 'Unassigned'}
            </strong>
          </span>
        </div>
      </div>

      {actionError && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-sm text-red-700">
          {actionError}
        </div>
      )}

      {isAgent && (
        <div className="flex flex-col gap-3 rounded-xl border border-slate-300 bg-slate-50 p-4">
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs font-bold uppercase tracking-wider text-slate-700">
              Support Agent Controls
            </span>
            <div>
              {!isAssignedToMe ? (
                <button
                  type="button"
                  className="cursor-pointer rounded-md bg-indigo-600 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-indigo-700 disabled:opacity-60"
                  disabled={updatingField}
                  onClick={() => handleUpdate({ assignedTo: currentUser._id })}
                >
                  Assign to Me
                </button>
              ) : (
                <button
                  type="button"
                  className="cursor-pointer rounded-md border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100 disabled:opacity-60"
                  disabled={updatingField}
                  onClick={() => handleUpdate({ assignedTo: null })}
                >
                  Unassign Me
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <label className="flex flex-col gap-1">
              <span className="text-xs font-semibold text-slate-600">Status</span>
              <select
                className={selectClass}
                value={ticket.status}
                disabled={updatingField}
                onChange={(e) => handleUpdate({ status: e.target.value as TicketStatus })}
              >
                {Object.entries(STATUS_LABELS).map(([val, label]) => (
                  <option key={val} value={val}>
                    {label}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-xs font-semibold text-slate-600">Priority</span>
              <select
                className={selectClass}
                value={ticket.priority}
                disabled={updatingField}
                onChange={(e) => handleUpdate({ priority: e.target.value as TicketPriority })}
              >
                {Object.entries(PRIORITY_LABELS).map(([val, label]) => (
                  <option key={val} value={val}>
                    {label}
                  </option>
                ))}
              </select>
            </label>

            <label className="flex flex-col gap-1">
              <span className="text-xs font-semibold text-slate-600">Assigned Agent</span>
              <select
                className={selectClass}
                value={ticket.assignedTo?._id ?? ''}
                disabled={updatingField}
                onChange={(e) =>
                  handleUpdate({ assignedTo: e.target.value ? e.target.value : null })
                }
              >
                <option value="">Unassigned</option>
                {agents.map((agent) => (
                  <option key={agent._id} value={agent._id}>
                    {agent.name}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>
      )}

      <div>
        <h3 className="mb-2 text-xs font-bold uppercase tracking-wider text-slate-500">
          Description
        </h3>
        <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-800">
          {ticket.description}
        </p>
      </div>

      <div className="flex flex-col gap-3 border-t border-slate-200 pt-4">
        <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500">
          Activity & Comments ({ticket.comments.length})
        </h3>

        {ticket.comments.length === 0 ? (
          <p className="text-sm text-slate-500">
            No comments yet. Add a comment below to start the conversation.
          </p>
        ) : (
          <div className="flex flex-col gap-2.5">
            {ticket.comments.map((comment) => {
              const isAgentComment =
                comment.author.role === 'agent' || comment.author.role === 'admin'
              return (
                <div
                  key={comment._id}
                  className={`rounded-xl border p-3.5 ${
                    isAgentComment
                      ? 'border-indigo-200 bg-indigo-50/50'
                      : 'border-slate-200 bg-slate-50'
                  }`}
                >
                  <div className="mb-1.5 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-sm">
                      <strong className="text-slate-900">{comment.author.name}</strong>
                      <RoleBadge role={comment.author.role} />
                    </div>
                    <span className="text-xs text-slate-500">
                      {formatRelativeTime(comment.createdAt)}
                    </span>
                  </div>
                  <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-800">
                    {comment.body}
                  </p>
                </div>
              )
            })}
          </div>
        )}

        <form onSubmit={handleCommentSubmit} className="mt-1 flex flex-col gap-2.5">
          <textarea
            rows={3}
            className="w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-indigo-600 focus:ring-2 focus:ring-indigo-500/20"
            value={commentBody}
            onChange={(e) => setCommentBody(e.target.value)}
            placeholder={`Reply as ${currentUser.name}...`}
            disabled={postingComment}
          />
          <div className="flex items-center justify-between gap-3">
            <span className="text-xs text-slate-500">
              Posting as <strong className="text-slate-700">{currentUser.name}</strong> (
              {currentUser.role})
            </span>
            <button
              type="submit"
              className="cursor-pointer rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
              disabled={postingComment || !commentBody.trim()}
            >
              {postingComment ? 'Posting...' : 'Post Comment'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
