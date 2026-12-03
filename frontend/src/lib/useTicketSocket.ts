import { useEffect } from 'react'
import { io } from 'socket.io-client'
import { getStoredToken } from '../api/client'
import { useAppDispatch } from '../store/hooks'
import {
  refreshStats,
  removeTicketFromSocket,
  upsertTicketFromSocket,
} from '../store/ticketsSlice'
import { addToast } from '../store/toastSlice'
import { STATUS_LABELS, type Ticket, type User } from '../types/ticket'

export function useTicketSocket(currentUser: User | null) {
  const dispatch = useAppDispatch()

  useEffect(() => {
    if (!currentUser) return

    const token = getStoredToken()
    if (!token) return

    const socketUrl = import.meta.env.VITE_SOCKET_URL ?? undefined
    const socket = io(socketUrl, {
      auth: { token },
      transports: ['websocket', 'polling'],
    })

    socket.on('ticket:created', (ticket: Ticket) => {
      dispatch(upsertTicketFromSocket(ticket))
      void dispatch(refreshStats())
      if (ticket.createdBy._id !== currentUser._id) {
        dispatch(
          addToast({
            type: 'success',
            message: `New ticket ${ticket.ticketNumber}: ${ticket.title}`,
          })
        )
      }
    })

    socket.on('ticket:updated', (ticket: Ticket) => {
      dispatch(upsertTicketFromSocket(ticket))
      void dispatch(refreshStats())
      if (ticket.assignedTo?._id !== currentUser._id || currentUser.role === 'employee') {
        dispatch(
          addToast({
            type: 'success',
            message: `${ticket.ticketNumber} updated (${STATUS_LABELS[ticket.status]})`,
          })
        )
      }
    })

    socket.on('ticket:commented', (ticket: Ticket) => {
      dispatch(upsertTicketFromSocket(ticket))
      const latestComment = ticket.comments[ticket.comments.length - 1]
      if (latestComment && latestComment.author._id !== currentUser._id) {
        dispatch(
          addToast({
            type: 'success',
            message: `${latestComment.author.name} commented on ${ticket.ticketNumber}`,
          })
        )
      }
    })

    socket.on(
      'ticket:deleted',
      (payload: { ticketId: string; ticketNumber: string }) => {
        dispatch(removeTicketFromSocket(payload.ticketId))
        void dispatch(refreshStats())
      }
    )

    return () => {
      socket.disconnect()
    }
  }, [dispatch, currentUser])
}
