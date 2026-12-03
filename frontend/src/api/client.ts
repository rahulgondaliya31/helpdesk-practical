import type {
  AuthResponse,
  Ticket,
  TicketCategory,
  TicketPriority,
  TicketStats,
  TicketStatus,
  User,
  UserRole,
} from '../types/ticket'

const API_BASE = import.meta.env.VITE_API_BASE_URL ?? '/api'
const TOKEN_KEY = 'pulsedesk_token'

export function getStoredToken(): string | null {
  return localStorage.getItem(TOKEN_KEY)
}

export function setStoredToken(token: string | null): void {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token)
  } else {
    localStorage.removeItem(TOKEN_KEY)
  }
}

async function request<T>(path: string, options?: RequestInit): Promise<T> {
  const token = getStoredToken()
  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
    ...((options?.headers as Record<string, string>) ?? {}),
  }

  if (token) {
    headers.Authorization = `Bearer ${token}`
  }

  const res = await fetch(`${API_BASE}${path}`, {
    ...options,
    headers,
  })

  const payload = await res.json().catch(() => ({}))
  if (!res.ok) {
    throw new Error(payload.error || `Request failed with status ${res.status}`)
  }
  return payload.data as T
}

export const api = {
  signup(input: {
    name: string
    email: string
    password: string
    department?: string
  }): Promise<AuthResponse> {
    return request<AuthResponse>('/auth/signup', {
      method: 'POST',
      body: JSON.stringify(input),
    })
  },

  login(input: { email: string; password: string }): Promise<AuthResponse> {
    return request<AuthResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(input),
    })
  },

  getMe(): Promise<User> {
    return request<User>('/auth/me')
  },

  listUsers(role?: UserRole): Promise<User[]> {
    const query = role ? `?role=${encodeURIComponent(role)}` : ''
    return request<User[]>(`/users${query}`)
  },

  updateUserRole(userId: string, role: UserRole): Promise<User> {
    return request<User>(`/users/${userId}/role`, {
      method: 'PATCH',
      body: JSON.stringify({ role }),
    })
  },

  getStats(): Promise<TicketStats> {
    return request<TicketStats>('/tickets/stats')
  },

  listTickets(params: {
    search?: string
    status?: string
    priority?: string
    category?: string
    createdBy?: string
    assignedTo?: string
    sortBy?: string
  }): Promise<Ticket[]> {
    const sp = new URLSearchParams()
    Object.entries(params).forEach(([key, value]) => {
      if (value && value !== 'all') {
        sp.set(key, value)
      }
    })
    const qs = sp.toString()
    return request<Ticket[]>(`/tickets${qs ? `?${qs}` : ''}`)
  },

  getTicket(id: string): Promise<Ticket> {
    return request<Ticket>(`/tickets/${id}`)
  },

  createTicket(input: {
    title: string
    description: string
    priority: TicketPriority
    category: TicketCategory
  }): Promise<Ticket> {
    return request<Ticket>('/tickets', {
      method: 'POST',
      body: JSON.stringify(input),
    })
  },

  updateTicket(
    id: string,
    input: {
      status?: TicketStatus
      priority?: TicketPriority
      category?: TicketCategory
      assignedTo?: string | null
    }
  ): Promise<Ticket> {
    return request<Ticket>(`/tickets/${id}`, {
      method: 'PATCH',
      body: JSON.stringify(input),
    })
  },

  addComment(id: string, input: { body: string }): Promise<Ticket> {
    return request<Ticket>(`/tickets/${id}/comments`, {
      method: 'POST',
      body: JSON.stringify(input),
    })
  },

  deleteTicket(id: string): Promise<{ ticketId: string; ticketNumber: string }> {
    return request<{ ticketId: string; ticketNumber: string }>(`/tickets/${id}`, {
      method: 'DELETE',
    })
  },
}
