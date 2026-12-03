import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'
import { api, getStoredToken, setStoredToken } from '../api/client'
import type { User, UserRole } from '../types/ticket'

interface AuthState {
  currentUser: User | null
  users: User[]
  authChecking: boolean
  submitting: boolean
  error: string | null
}

const initialState: AuthState = {
  currentUser: null,
  users: [],
  authChecking: Boolean(getStoredToken()),
  submitting: false,
  error: null,
}

export const checkAuthSession = createAsyncThunk<User | null>(
  'auth/checkSession',
  async () => {
    const token = getStoredToken()
    if (!token) return null
    try {
      return await api.getMe()
    } catch {
      setStoredToken(null)
      return null
    }
  }
)

export const loginUser = createAsyncThunk<
  User,
  { email: string; password: string },
  { rejectValue: string }
>('auth/login', async (credentials, { rejectWithValue }) => {
  try {
    const res = await api.login(credentials)
    setStoredToken(res.token)
    return await api.getMe()
  } catch (err) {
    return rejectWithValue(err instanceof Error ? err.message : 'Login failed')
  }
})

export const signupUser = createAsyncThunk<
  User,
  { name: string; email: string; password: string; department?: string },
  { rejectValue: string }
>('auth/signup', async (payload, { rejectWithValue }) => {
  try {
    const res = await api.signup(payload)
    setStoredToken(res.token)
    return await api.getMe()
  } catch (err) {
    return rejectWithValue(err instanceof Error ? err.message : 'Sign up failed')
  }
})

export const fetchUsers = createAsyncThunk<User[], void, { rejectValue: string }>(
  'auth/fetchUsers',
  async (_, { rejectWithValue }) => {
    try {
      return await api.listUsers()
    } catch (err) {
      return rejectWithValue(err instanceof Error ? err.message : 'Failed to load users')
    }
  }
)

export const changeUserRole = createAsyncThunk<
  User,
  { userId: string; role: UserRole },
  { rejectValue: string }
>('auth/changeUserRole', async ({ userId, role }, { rejectWithValue }) => {
  try {
    return await api.updateUserRole(userId, role)
  } catch (err) {
    return rejectWithValue(err instanceof Error ? err.message : 'Failed to update user role')
  }
})

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    logout(state) {
      setStoredToken(null)
      state.currentUser = null
      state.users = []
      state.error = null
    },
    clearAuthError(state) {
      state.error = null
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(checkAuthSession.pending, (state) => {
        state.authChecking = true
      })
      .addCase(checkAuthSession.fulfilled, (state, action) => {
        state.authChecking = false
        state.currentUser = action.payload
      })
      .addCase(checkAuthSession.rejected, (state) => {
        state.authChecking = false
        state.currentUser = null
      })
      .addCase(loginUser.pending, (state) => {
        state.submitting = true
        state.error = null
      })
      .addCase(loginUser.fulfilled, (state, action) => {
        state.submitting = false
        state.currentUser = action.payload
      })
      .addCase(loginUser.rejected, (state, action) => {
        state.submitting = false
        state.error = action.payload ?? 'Login failed'
      })
      .addCase(signupUser.pending, (state) => {
        state.submitting = true
        state.error = null
      })
      .addCase(signupUser.fulfilled, (state, action) => {
        state.submitting = false
        state.currentUser = action.payload
      })
      .addCase(signupUser.rejected, (state, action) => {
        state.submitting = false
        state.error = action.payload ?? 'Sign up failed'
      })
      .addCase(fetchUsers.fulfilled, (state, action) => {
        state.users = action.payload
      })
      .addCase(changeUserRole.fulfilled, (state, action) => {
        const updated = action.payload
        state.users = state.users.map((u) => (u._id === updated._id ? updated : u))
        if (state.currentUser?._id === updated._id) {
          state.currentUser = updated
        }
      })
  },
})

export const { logout, clearAuthError } = authSlice.actions
export default authSlice.reducer
