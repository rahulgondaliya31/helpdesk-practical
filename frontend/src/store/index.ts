import { configureStore } from '@reduxjs/toolkit'
import authReducer from './authSlice'
import ticketsReducer from './ticketsSlice'
import toastReducer from './toastSlice'

export const store = configureStore({
  reducer: {
    auth: authReducer,
    tickets: ticketsReducer,
    toast: toastReducer,
  },
})

export type RootState = ReturnType<typeof store.getState>
export type AppDispatch = typeof store.dispatch
