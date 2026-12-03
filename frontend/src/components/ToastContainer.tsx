import { useEffect } from 'react'
import { useAppDispatch, useAppSelector } from '../store/hooks'
import { dismissToast, type ToastItem } from '../store/toastSlice'

function ToastCard({ toast }: { toast: ToastItem }) {
  const dispatch = useAppDispatch()

  useEffect(() => {
    const timer = setTimeout(() => {
      dispatch(dismissToast(toast.id))
    }, 3500)
    return () => clearTimeout(timer)
  }, [dispatch, toast.id])

  const isSuccess = toast.type === 'success'

  return (
    <div
      role="status"
      aria-live="polite"
      className={`flex items-start justify-between gap-3 rounded-xl border px-4 py-3 text-sm font-medium shadow-lg transition ${
        isSuccess
          ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
          : 'border-rose-200 bg-rose-50 text-rose-900'
      }`}
    >
      <div className="flex items-center gap-2.5">
        <span
          className={`grid h-5 w-5 shrink-0 place-items-center rounded-full text-xs font-bold text-white ${
            isSuccess ? 'bg-emerald-600' : 'bg-rose-600'
          }`}
          aria-hidden="true"
        >
          {isSuccess ? '✓' : '!'}
        </span>
        <span>{toast.message}</span>
      </div>
      <button
        type="button"
        onClick={() => dispatch(dismissToast(toast.id))}
        aria-label="Dismiss notification"
        className="cursor-pointer rounded px-1 text-xs opacity-60 transition hover:opacity-100"
      >
        ✕
      </button>
    </div>
  )
}

export function ToastContainer() {
  const toasts = useAppSelector((state) => state.toast.items)

  if (toasts.length === 0) return null

  return (
    <div className="fixed right-4 bottom-4 z-[100] flex w-full max-w-sm flex-col gap-2">
      {toasts.map((toast) => (
        <ToastCard key={toast.id} toast={toast} />
      ))}
    </div>
  )
}
