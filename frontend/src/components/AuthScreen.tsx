import { useState, type FormEvent } from 'react'
import { clearAuthError, loginUser, signupUser } from '../store/authSlice'
import { useAppDispatch, useAppSelector } from '../store/hooks'

const DEMO_ACCOUNTS = [
  { label: 'Employee (Alice)', email: 'alice.johnson@company.internal', password: 'password123' },
  { label: 'Agent (Priya)', email: 'priya.nair@company.internal', password: 'password123' },
  { label: 'Admin (Elena)', email: 'elena.admin@company.internal', password: 'password123' },
]

export function AuthScreen() {
  const dispatch = useAppDispatch()
  const { submitting, error } = useAppSelector((state) => state.auth)

  const [mode, setMode] = useState<'login' | 'signup'>('login')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [department, setDepartment] = useState('')
  const [password, setPassword] = useState('')

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault()
    if (mode === 'login') {
      await dispatch(loginUser({ email: email.trim(), password }))
    } else {
      await dispatch(
        signupUser({
          name: name.trim(),
          email: email.trim(),
          password,
          department: department.trim() || undefined,
        })
      )
    }
  }

  const switchMode = (nextMode: 'login' | 'signup') => {
    setMode(nextMode)
    dispatch(clearAuthError())
  }

  const fillDemo = (demoEmail: string, demoPassword: string) => {
    setMode('login')
    setEmail(demoEmail)
    setPassword(demoPassword)
    dispatch(clearAuthError())
  }

  const inputClass =
    'w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 outline-none transition focus:border-indigo-600 focus:ring-2 focus:ring-indigo-500/20'

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 p-6">
      <div className="flex w-full max-w-md flex-col gap-5 rounded-2xl border border-slate-200 bg-white p-7 shadow-xl">
        <div className="flex items-center gap-3">
          <div
            className="grid h-10 w-10 place-items-center rounded-xl bg-indigo-600 text-lg font-bold text-white"
            aria-hidden="true"
          >
            P
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">PulseDesk</h1>
            <p className="text-sm text-slate-500">Internal Support Ticket Portal</p>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-1.5 rounded-lg bg-slate-100 p-1" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'login'}
            className={`rounded-md px-3 py-1.5 text-sm font-medium transition ${
              mode === 'login'
                ? 'bg-white font-semibold text-indigo-600 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
            onClick={() => switchMode('login')}
          >
            Log In
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={mode === 'signup'}
            className={`rounded-md px-3 py-1.5 text-sm font-medium transition ${
              mode === 'signup'
                ? 'bg-white font-semibold text-indigo-600 shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
            onClick={() => switchMode('signup')}
          >
            Sign Up
          </button>
        </div>

        {error && (
          <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2.5 text-sm text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col gap-3.5">
          {mode === 'signup' && (
            <>
              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-semibold text-slate-700">Full Name</span>
                <input
                  type="text"
                  className={inputClass}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Jane Doe"
                  required
                  autoFocus
                />
              </label>

              <label className="flex flex-col gap-1.5">
                <span className="text-xs font-semibold text-slate-700">Department (optional)</span>
                <input
                  type="text"
                  className={inputClass}
                  value={department}
                  onChange={(e) => setDepartment(e.target.value)}
                  placeholder="e.g. Engineering, Finance"
                />
              </label>
            </>
          )}

          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-slate-700">Work Email</span>
            <input
              type="email"
              className={inputClass}
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@company.internal"
              required
              autoFocus={mode === 'login'}
            />
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="text-xs font-semibold text-slate-700">Password</span>
            <input
              type="password"
              className={inputClass}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={mode === 'signup' ? 'At least 6 characters' : 'Enter your password'}
              minLength={mode === 'signup' ? 6 : 1}
              required
            />
          </label>

          {mode === 'signup' && (
            <p className="text-xs text-slate-500">
              New accounts are created with the Employee role by default.
            </p>
          )}

          <button
            type="submit"
            className="mt-1 w-full cursor-pointer rounded-lg bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
            disabled={submitting}
          >
            {submitting
              ? mode === 'login'
                ? 'Logging in...'
                : 'Creating account...'
              : mode === 'login'
                ? 'Log In'
                : 'Create Account'}
          </button>
        </form>

        {mode === 'login' && (
          <div className="flex flex-col gap-2 border-t border-slate-200 pt-3.5">
            <span className="text-xs text-slate-500">
              Quick fill seeded accounts (password: password123):
            </span>
            <div className="flex flex-wrap gap-2">
              {DEMO_ACCOUNTS.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  className="cursor-pointer rounded-md border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 transition hover:bg-slate-100"
                  onClick={() => fillDemo(acc.email, acc.password)}
                >
                  {acc.label}
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
