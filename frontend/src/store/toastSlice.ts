import { createSlice, type PayloadAction } from '@reduxjs/toolkit'
import { changeUserRole, loginUser, logout, signupUser } from './authSlice'
import {
  addTicketComment,
  createTicket,
  deleteTicket,
  fetchTicketsAndStats,
  updateTicket,
} from './ticketsSlice'

export type ToastType = 'success' | 'error'

export interface ToastItem {
  id: string
  type: ToastType
  message: string
}

interface ToastState {
  items: ToastItem[]
}

const initialState: ToastState = {
  items: [],
}

function makeToast(type: ToastType, message: string): ToastItem {
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    type,
    message,
  }
}

function pushToast(state: ToastState, type: ToastType, message: string) {
  state.items.push(makeToast(type, message))
  if (state.items.length > 5) {
    state.items.shift()
  }
}

const toastSlice = createSlice({
  name: 'toast',
  initialState,
  reducers: {
    addToast(state, action: PayloadAction<{ type: ToastType; message: string }>) {
      pushToast(state, action.payload.type, action.payload.message)
    },
    dismissToast(state, action: PayloadAction<string>) {
      state.items = state.items.filter((t) => t.id !== action.payload)
    },
  },
  extraReducers: (builder) => {
    builder
      // Auth
      .addCase(loginUser.fulfilled, (state, action) => {
        pushToast(state, 'success', `Welcome back, ${action.payload.name}!`)
      })
      .addCase(loginUser.rejected, (state, action) => {
        pushToast(state, 'error', action.payload ?? 'Login failed')
      })
      .addCase(signupUser.fulfilled, (state, action) => {
        pushToast(state, 'success', `Account created for ${action.payload.name}`)
      })
      .addCase(signupUser.rejected, (state, action) => {
        pushToast(state, 'error', action.payload ?? 'Sign up failed')
      })
      .addCase(logout, (state) => {
        pushToast(state, 'success', 'Logged out successfully')
      })
      .addCase(changeUserRole.fulfilled, (state, action) => {
        pushToast(
          state,
          'success',
          `Updated ${action.payload.name}'s role to ${action.payload.role}`
        )
      })
      .addCase(changeUserRole.rejected, (state, action) => {
        pushToast(state, 'error', action.payload ?? 'Failed to update user role')
      })
      // Tickets
      .addCase(fetchTicketsAndStats.rejected, (state, action) => {
        pushToast(state, 'error', action.payload ?? 'Failed to load tickets')
      })
      .addCase(createTicket.fulfilled, (state, action) => {
        pushToast(state, 'success', `Ticket ${action.payload.ticket.ticketNumber} created`)
      })
      .addCase(createTicket.rejected, (state, action) => {
        pushToast(state, 'error', action.payload ?? 'Failed to create ticket')
      })
      .addCase(updateTicket.fulfilled, (state, action) => {
        pushToast(state, 'success', `Ticket ${action.payload.ticket.ticketNumber} updated`)
      })
      .addCase(updateTicket.rejected, (state, action) => {
        pushToast(state, 'error', action.payload ?? 'Failed to update ticket')
      })
      .addCase(addTicketComment.fulfilled, (state) => {
        pushToast(state, 'success', 'Comment posted')
      })
      .addCase(addTicketComment.rejected, (state, action) => {
        pushToast(state, 'error', action.payload ?? 'Failed to post comment')
      })
      .addCase(deleteTicket.fulfilled, (state, action) => {
        pushToast(state, 'success', `Ticket ${action.payload.ticketNumber} deleted`)
      })
      .addCase(deleteTicket.rejected, (state, action) => {
        pushToast(state, 'error', action.payload ?? 'Failed to delete ticket')
      })
  },
})

export const { addToast, dismissToast } = toastSlice.actions
export default toastSlice.reducer
