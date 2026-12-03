import { createAsyncThunk, createSlice, type PayloadAction } from '@reduxjs/toolkit'
import { api } from '../api/client'
import type {
  Ticket,
  TicketCategory,
  TicketFilters,
  TicketPriority,
  TicketStats,
  TicketStatus,
} from '../types/ticket'

export const DEFAULT_FILTERS: TicketFilters = {
  search: '',
  status: 'all',
  priority: 'all',
  category: 'all',
  view: 'all',
  sortBy: 'newest',
}

interface TicketsState {
  items: Ticket[]
  stats: TicketStats | null
  selectedTicketId: string | null
  filters: TicketFilters
  loading: boolean
  error: string | null
}

const initialState: TicketsState = {
  items: [],
  stats: null,
  selectedTicketId: null,
  filters: DEFAULT_FILTERS,
  loading: false,
  error: null,
}

export const fetchTicketsAndStats = createAsyncThunk<
  { tickets: Ticket[]; stats: TicketStats },
  { userId: string; filters: TicketFilters; searchQuery: string },
  { rejectValue: string }
>('tickets/fetchAll', async ({ userId, filters, searchQuery }, { rejectWithValue }) => {
  try {
    const queryParams: Parameters<typeof api.listTickets>[0] = {
      search: searchQuery,
      status: filters.status,
      priority: filters.priority,
      category: filters.category,
      sortBy: filters.sortBy,
    }

    if (filters.view === 'my_tickets') {
      queryParams.createdBy = userId
    } else if (filters.view === 'assigned_to_me') {
      queryParams.assignedTo = userId
    } else if (filters.view === 'unassigned') {
      queryParams.assignedTo = 'unassigned'
    }

    const [tickets, stats] = await Promise.all([
      api.listTickets(queryParams),
      api.getStats(),
    ])

    return { tickets, stats }
  } catch (err) {
    return rejectWithValue(err instanceof Error ? err.message : 'Failed to load tickets')
  }
})

export const createTicket = createAsyncThunk<
  { ticket: Ticket; stats: TicketStats },
  {
    title: string
    description: string
    priority: TicketPriority
    category: TicketCategory
  },
  { rejectValue: string }
>('tickets/create', async (input, { rejectWithValue }) => {
  try {
    const ticket = await api.createTicket(input)
    const stats = await api.getStats()
    return { ticket, stats }
  } catch (err) {
    return rejectWithValue(err instanceof Error ? err.message : 'Failed to create ticket')
  }
})

export const updateTicket = createAsyncThunk<
  { ticket: Ticket; stats: TicketStats },
  {
    ticketId: string
    patch: {
      status?: TicketStatus
      priority?: TicketPriority
      assignedTo?: string | null
    }
  },
  { rejectValue: string }
>('tickets/update', async ({ ticketId, patch }, { rejectWithValue }) => {
  try {
    const ticket = await api.updateTicket(ticketId, patch)
    const stats = await api.getStats()
    return { ticket, stats }
  } catch (err) {
    return rejectWithValue(err instanceof Error ? err.message : 'Failed to update ticket')
  }
})

export const addTicketComment = createAsyncThunk<
  Ticket,
  { ticketId: string; body: string },
  { rejectValue: string }
>('tickets/addComment', async ({ ticketId, body }, { rejectWithValue }) => {
  try {
    return await api.addComment(ticketId, { body })
  } catch (err) {
    return rejectWithValue(err instanceof Error ? err.message : 'Failed to post comment')
  }
})

export const refreshStats = createAsyncThunk<TicketStats>(
  'tickets/refreshStats',
  async () => api.getStats()
)

export const deleteTicket = createAsyncThunk<
  { ticketId: string; ticketNumber: string; stats: TicketStats },
  string,
  { rejectValue: string }
>('tickets/delete', async (ticketId, { rejectWithValue }) => {
  try {
    const res = await api.deleteTicket(ticketId)
    const stats = await api.getStats()
    return { ...res, stats }
  } catch (err) {
    return rejectWithValue(err instanceof Error ? err.message : 'Failed to delete ticket')
  }
})

const ticketsSlice = createSlice({
  name: 'tickets',
  initialState,
  reducers: {
    setSelectedTicketId(state, action: PayloadAction<string | null>) {
      state.selectedTicketId = action.payload
    },
    updateFilters(state, action: PayloadAction<Partial<TicketFilters>>) {
      state.filters = { ...state.filters, ...action.payload }
    },
    resetFilters(state) {
      state.filters = DEFAULT_FILTERS
    },
    resetTicketsState(state) {
      state.items = []
      state.stats = null
      state.selectedTicketId = null
      state.filters = DEFAULT_FILTERS
      state.error = null
    },
    upsertTicketFromSocket(state, action: PayloadAction<Ticket>) {
      const incoming = action.payload
      const index = state.items.findIndex((t) => t._id === incoming._id)
      if (index >= 0) {
        state.items[index] = incoming
      } else {
        state.items = [incoming, ...state.items]
      }
    },
    removeTicketFromSocket(state, action: PayloadAction<string>) {
      const removedId = action.payload
      state.items = state.items.filter((t) => t._id !== removedId)
      if (state.selectedTicketId === removedId) {
        state.selectedTicketId = state.items[0]?._id ?? null
      }
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchTicketsAndStats.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(fetchTicketsAndStats.fulfilled, (state, action) => {
        state.loading = false
        state.items = action.payload.tickets
        state.stats = action.payload.stats
        const stillExists =
          state.selectedTicketId &&
          action.payload.tickets.some((t) => t._id === state.selectedTicketId)
        if (!stillExists) {
          state.selectedTicketId = action.payload.tickets[0]?._id ?? null
        }
      })
      .addCase(fetchTicketsAndStats.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload ?? 'Failed to load tickets'
      })
      .addCase(createTicket.fulfilled, (state, action) => {
        const created = action.payload.ticket
        const exists = state.items.some((t) => t._id === created._id)
        if (!exists) {
          state.items = [created, ...state.items]
        }
        state.stats = action.payload.stats
        state.selectedTicketId = created._id
      })
      .addCase(updateTicket.fulfilled, (state, action) => {
        const updated = action.payload.ticket
        state.items = state.items.map((t) => (t._id === updated._id ? updated : t))
        state.stats = action.payload.stats
      })
      .addCase(addTicketComment.fulfilled, (state, action) => {
        const updated = action.payload
        state.items = state.items.map((t) => (t._id === updated._id ? updated : t))
      })
      .addCase(refreshStats.fulfilled, (state, action) => {
        state.stats = action.payload
      })
      .addCase(deleteTicket.fulfilled, (state, action) => {
        const { ticketId, stats } = action.payload
        state.items = state.items.filter((t) => t._id !== ticketId)
        state.stats = stats
        if (state.selectedTicketId === ticketId) {
          state.selectedTicketId = state.items[0]?._id ?? null
        }
      })
  },
})

export const {
  setSelectedTicketId,
  updateFilters,
  resetFilters,
  resetTicketsState,
  upsertTicketFromSocket,
  removeTicketFromSocket,
} = ticketsSlice.actions
export default ticketsSlice.reducer
