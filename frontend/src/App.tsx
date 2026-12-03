import { useEffect, useMemo, useState } from 'react'
import {
  changeUserRole,
  checkAuthSession,
  fetchUsers,
  logout,
} from './store/authSlice'
import { useAppDispatch, useAppSelector } from './store/hooks'
import {
  addTicketComment,
  createTicket,
  deleteTicket,
  fetchTicketsAndStats,
  resetFilters,
  resetTicketsState,
  setSelectedTicketId,
  updateFilters,
  updateTicket,
} from './store/ticketsSlice'
import {
  CATEGORY_LABELS,
  PRIORITY_LABELS,
  STATUS_LABELS,
  type TicketCategory,
  type TicketFilters,
  type TicketPriority,
  type TicketStatus,
  type UserRole,
} from './types/ticket'
import { AuthScreen } from './components/AuthScreen'
import {
  CategoryBadge,
  PriorityBadge,
  RoleBadge,
  StatusBadge,
  formatRelativeTime,
} from './components/Badges'
import { CreateTicketModal } from './components/CreateTicketModal'
import { TicketDetail } from './components/TicketDetail'
import { useTicketSocket } from './lib/useTicketSocket'

export function App() {
  const dispatch = useAppDispatch()
  const { currentUser, users, authChecking } = useAppSelector((state) => state.auth)
  const {
    items: tickets,
    stats,
    selectedTicketId,
    filters,
    loading,
    error,
  } = useAppSelector((state) => state.tickets)

  const [debouncedSearch, setDebouncedSearch] = useState('')
  const [showCreateModal, setShowCreateModal] = useState(false)
  const [showRolesModal, setShowRolesModal] = useState(false)

  const canWorkTickets = currentUser?.role === 'agent' || currentUser?.role === 'admin'
  const isAdmin = currentUser?.role === 'admin'

  const agents = useMemo(
    () => users.filter((u) => u.role === 'agent' || u.role === 'admin'),
    [users]
  )

  const selectedTicket = useMemo(
    () => tickets.find((t) => t._id === selectedTicketId) ?? null,
    [tickets, selectedTicketId]
  )

  // Verify JWT session & fetch logged-in user profile on mount
  useEffect(() => {
    void dispatch(checkAuthSession())
  }, [dispatch])

  useTicketSocket(currentUser)

  // Debounce search query
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(filters.search), 220)
    return () => clearTimeout(timer)
  }, [filters.search])

  // Load users list once authenticated
  useEffect(() => {
    if (currentUser) {
      void dispatch(fetchUsers())
    }
  }, [dispatch, currentUser])

  // Fetch tickets & stats whenever user or filters change
  useEffect(() => {
    if (!currentUser) return
    void dispatch(
      fetchTicketsAndStats({
        userId: currentUser._id,
        filters,
        searchQuery: debouncedSearch,
      })
    )
  }, [
    dispatch,
    currentUser,
    debouncedSearch,
    filters.status,
    filters.priority,
    filters.category,
    filters.view,
    filters.sortBy,
  ])

  const handleLogout = () => {
    dispatch(logout())
    dispatch(resetTicketsState())
  }

  const handleCreateTicket = async (data: {
    title: string
    description: string
    priority: TicketPriority
    category: TicketCategory
  }) => {
    await dispatch(createTicket(data)).unwrap()
  }

  const handleUpdateTicket = async (
    ticketId: string,
    patch: {
      status?: TicketStatus
      priority?: TicketPriority
      assignedTo?: string | null
    }
  ) => {
    await dispatch(updateTicket({ ticketId, patch })).unwrap()
  }

  const handleAddComment = async (ticketId: string, body: string) => {
    await dispatch(addTicketComment({ ticketId, body })).unwrap()
  }

  const handleDeleteTicket = async (ticketId: string) => {
    await dispatch(deleteTicket(ticketId)).unwrap()
  }

  const handleRoleChange = (userId: string, role: UserRole) => {
    void dispatch(changeUserRole({ userId, role }))
  }

  if (authChecking) {
    return (
      <div className="grid min-h-screen place-items-center bg-slate-50 text-sm text-slate-500">
        Verifying session...
      </div>
    )
  }

  if (!currentUser) {
    return <AuthScreen />
  }

  const hasActiveFilters =
    filters.search !== '' ||
    filters.status !== 'all' ||
    filters.priority !== 'all' ||
    filters.category !== 'all' ||
    filters.view !== 'all'

  const selectClass =
    'rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-sm text-slate-800 outline-none focus:border-indigo-600 focus:ring-2 focus:ring-indigo-500/20'

  return (
    <div className="mx-auto flex min-h-screen max-w-[1400px] flex-col gap-4 px-4 py-5 sm:px-6">
      <header className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white px-5 py-3.5 shadow-xs">
        <div className="flex items-center gap-3">
          <div
            className="grid h-9 w-9 place-items-center rounded-xl bg-indigo-600 text-base font-bold text-white"
            aria-hidden="true"
          >
            P
          </div>
          <div>
            <h1 className="text-lg font-bold leading-tight text-slate-900">PulseDesk</h1>
            <span className="text-xs text-slate-500">Internal Support Portal</span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5">
            <div className="flex flex-col leading-tight">
              <strong className="text-sm text-slate-900">{currentUser.name}</strong>
              <span className="text-xs text-slate-500">{currentUser.email}</span>
            </div>
            <RoleBadge role={currentUser.role} />
          </div>

          {isAdmin && (
            <button
              type="button"
              className="cursor-pointer rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
              onClick={() => setShowRolesModal(true)}
            >
              Manage Roles
            </button>
          )}

          <button
            type="button"
            className="cursor-pointer rounded-lg bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-700"
            onClick={() => setShowCreateModal(true)}
          >
            + Raise Ticket
          </button>

          <button
            type="button"
            className="cursor-pointer rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-100"
            onClick={handleLogout}
          >
            Log Out
          </button>
        </div>
      </header>

      {stats && (
        <section
          className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6"
          aria-label="Ticket overview"
        >
          {[
            {
              label: 'Total Tickets',
              value: stats.total,
              active: filters.status === 'all' && filters.view === 'all',
              onClick: () => dispatch(updateFilters({ status: 'all', view: 'all' })),
            },
            {
              label: 'Open',
              value: stats.byStatus.open,
              active: filters.status === 'open',
              onClick: () => dispatch(updateFilters({ status: 'open', view: 'all' })),
            },
            {
              label: 'In Progress',
              value: stats.byStatus.in_progress,
              active: filters.status === 'in_progress',
              onClick: () => dispatch(updateFilters({ status: 'in_progress', view: 'all' })),
            },
            {
              label: 'Waiting on User',
              value: stats.byStatus.waiting_on_user,
              active: filters.status === 'waiting_on_user',
              onClick: () => dispatch(updateFilters({ status: 'waiting_on_user', view: 'all' })),
            },
            {
              label: 'Unassigned',
              value: stats.unassigned,
              active: filters.view === 'unassigned',
              onClick: () => dispatch(updateFilters({ status: 'all', view: 'unassigned' })),
            },
            {
              label: 'Resolved',
              value: stats.byStatus.resolved,
              active: filters.status === 'resolved',
              onClick: () => dispatch(updateFilters({ status: 'resolved', view: 'all' })),
            },
          ].map((card) => (
            <button
              key={card.label}
              type="button"
              onClick={card.onClick}
              className={`flex cursor-pointer flex-col gap-0.5 rounded-xl border px-3.5 py-3 text-left transition ${
                card.active
                  ? 'border-indigo-500 bg-indigo-50'
                  : 'border-slate-200 bg-white hover:border-indigo-200'
              }`}
            >
              <span className="text-xl font-bold text-slate-900">{card.value}</span>
              <span className="text-xs font-medium text-slate-500">{card.label}</span>
            </button>
          ))}
        </section>
      )}

      <section className="flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="flex flex-wrap gap-1.5 border-b border-slate-200 pb-2.5" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={filters.view === 'all'}
            className={`cursor-pointer rounded-lg px-3 py-1.5 text-sm font-medium transition ${
              filters.view === 'all'
                ? 'bg-indigo-50 font-semibold text-indigo-600'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
            onClick={() => dispatch(updateFilters({ view: 'all' }))}
          >
            {canWorkTickets ? 'All Tickets' : 'My Tickets'}
          </button>

          {canWorkTickets && (
            <>
              <button
                type="button"
                role="tab"
                aria-selected={filters.view === 'my_tickets'}
                className={`cursor-pointer rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                  filters.view === 'my_tickets'
                    ? 'bg-indigo-50 font-semibold text-indigo-600'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
                onClick={() => dispatch(updateFilters({ view: 'my_tickets' }))}
              >
                Raised by Me
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={filters.view === 'assigned_to_me'}
                className={`cursor-pointer rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                  filters.view === 'assigned_to_me'
                    ? 'bg-indigo-50 font-semibold text-indigo-600'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
                onClick={() => dispatch(updateFilters({ view: 'assigned_to_me' }))}
              >
                Assigned to Me
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={filters.view === 'unassigned'}
                className={`cursor-pointer rounded-lg px-3 py-1.5 text-sm font-medium transition ${
                  filters.view === 'unassigned'
                    ? 'bg-indigo-50 font-semibold text-indigo-600'
                    : 'text-slate-600 hover:bg-slate-100'
                }`}
                onClick={() => dispatch(updateFilters({ view: 'unassigned' }))}
              >
                Unassigned Queue
              </button>
            </>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <input
            type="search"
            className="min-w-[240px] flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-indigo-600 focus:ring-2 focus:ring-indigo-500/20"
            placeholder="Search by ticket #, title, or description..."
            value={filters.search}
            onChange={(e) => dispatch(updateFilters({ search: e.target.value }))}
          />

          <select
            aria-label="Filter by status"
            className={selectClass}
            value={filters.status}
            onChange={(e) =>
              dispatch(updateFilters({ status: e.target.value as TicketStatus | 'all' }))
            }
          >
            <option value="all">All Statuses</option>
            {Object.entries(STATUS_LABELS).map(([val, label]) => (
              <option key={val} value={val}>
                {label}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by priority"
            className={selectClass}
            value={filters.priority}
            onChange={(e) =>
              dispatch(updateFilters({ priority: e.target.value as TicketPriority | 'all' }))
            }
          >
            <option value="all">All Priorities</option>
            {Object.entries(PRIORITY_LABELS).map(([val, label]) => (
              <option key={val} value={val}>
                {label}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by category"
            className={selectClass}
            value={filters.category}
            onChange={(e) =>
              dispatch(updateFilters({ category: e.target.value as TicketCategory | 'all' }))
            }
          >
            <option value="all">All Categories</option>
            {Object.entries(CATEGORY_LABELS).map(([val, label]) => (
              <option key={val} value={val}>
                {label}
              </option>
            ))}
          </select>

          <select
            aria-label="Sort tickets"
            className={selectClass}
            value={filters.sortBy}
            onChange={(e) =>
              dispatch(updateFilters({ sortBy: e.target.value as TicketFilters['sortBy'] }))
            }
          >
            <option value="newest">Newest First</option>
            <option value="oldest">Oldest First</option>
            <option value="priority">Highest Priority</option>
          </select>

          {hasActiveFilters && (
            <button
              type="button"
              className="cursor-pointer rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100"
              onClick={() => dispatch(resetFilters())}
            >
              Reset
            </button>
          )}
        </div>
      </section>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-700">
          {error}
        </div>
      )}

      <main className="grid flex-1 grid-cols-1 items-start gap-4 lg:grid-cols-[400px_1fr]">
        <aside className="max-h-[360px] overflow-y-auto rounded-2xl border border-slate-200 bg-white shadow-xs lg:max-h-[calc(100vh-280px)]">
          {loading ? (
            <div className="p-10 text-center text-sm text-slate-500">Loading tickets...</div>
          ) : tickets.length === 0 ? (
            <div className="flex flex-col items-center gap-3 p-10 text-center text-sm text-slate-500">
              <p>No tickets match your current filters.</p>
              {hasActiveFilters && (
                <button
                  type="button"
                  className="cursor-pointer rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100"
                  onClick={() => dispatch(resetFilters())}
                >
                  Clear Filters
                </button>
              )}
            </div>
          ) : (
            <ul className="divide-y divide-slate-200">
              {tickets.map((ticket) => {
                const isSelected = ticket._id === selectedTicket?._id
                return (
                  <li key={ticket._id}>
                    <button
                      type="button"
                      className={`flex w-full cursor-pointer flex-col gap-2 border-l-[3px] px-4 py-3.5 text-left transition ${
                        isSelected
                          ? 'border-l-indigo-600 bg-indigo-50/70'
                          : 'border-l-transparent hover:bg-slate-50'
                      }`}
                      onClick={() => dispatch(setSelectedTicketId(ticket._id))}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-mono text-xs font-semibold text-slate-500">
                          {ticket.ticketNumber}
                        </span>
                        <PriorityBadge priority={ticket.priority} />
                      </div>
                      <h3 className="text-sm font-semibold leading-snug text-slate-900">
                        {ticket.title}
                      </h3>
                      <div className="flex flex-wrap gap-1.5">
                        <StatusBadge status={ticket.status} />
                        <CategoryBadge category={ticket.category} />
                      </div>
                      <div className="flex items-center justify-between text-xs text-slate-500">
                        <span>
                          {ticket.assignedTo
                            ? `Assigned: ${ticket.assignedTo.name}`
                            : 'Unassigned'}
                        </span>
                        <span>
                          {ticket.comments.length > 0 ? `💬 ${ticket.comments.length} · ` : ''}
                          {formatRelativeTime(ticket.createdAt)}
                        </span>
                      </div>
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </aside>

        <section className="min-h-[480px] rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          {selectedTicket ? (
            <TicketDetail
              ticket={selectedTicket}
              currentUser={currentUser}
              agents={agents}
              onUpdateTicket={handleUpdateTicket}
              onAddComment={handleAddComment}
              onDeleteTicket={handleDeleteTicket}
            />
          ) : (
            <div className="flex min-h-[420px] items-center justify-center text-center text-sm text-slate-500">
              <p>Select a ticket from the list to view details, comments, and status updates.</p>
            </div>
          )}
        </section>
      </main>

      {showCreateModal && (
        <CreateTicketModal
          currentUser={currentUser}
          onClose={() => setShowCreateModal(false)}
          onSubmit={handleCreateTicket}
        />
      )}

      {showRolesModal && isAdmin && (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-slate-900/50 p-4 backdrop-blur-[1px]"
          onClick={() => setShowRolesModal(false)}
        >
          <div
            className="flex w-full max-w-lg flex-col gap-4 rounded-2xl bg-white p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
            role="dialog"
            aria-modal="true"
          >
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-lg font-bold text-slate-900">Manage User Roles</h2>
                <p className="text-xs text-slate-500">
                  Assign Employee, Support Agent, or Admin roles
                </p>
              </div>
              <button
                type="button"
                className="cursor-pointer rounded-md px-2 py-1 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                onClick={() => setShowRolesModal(false)}
                aria-label="Close modal"
              >
                ✕
              </button>
            </div>
            <div className="flex max-h-96 flex-col gap-2.5 overflow-y-auto">
              {users.map((u) => (
                <div
                  key={u._id}
                  className="flex items-center justify-between gap-3 rounded-lg border border-slate-200 px-3 py-2.5"
                >
                  <div>
                    <strong className="text-sm text-slate-900">{u.name}</strong>
                    <div className="text-xs text-slate-500">{u.email}</div>
                  </div>
                  <select
                    aria-label={`Role for ${u.name}`}
                    className={selectClass}
                    value={u.role}
                    onChange={(e) => handleRoleChange(u._id, e.target.value as UserRole)}
                  >
                    <option value="employee">Employee</option>
                    <option value="agent">Support Agent</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}

export default App
