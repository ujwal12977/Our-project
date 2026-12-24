import { createContext, useCallback, useContext, useState, type ReactNode } from 'react'
import { CheckCircle2, Info, AlertCircle, X } from 'lucide-react'
import type { ToastKind, ToastMessage } from '../types'
import { cn, uid } from '../lib/utils'

interface ToastContextValue {
  notify: (text: string, kind?: ToastKind) => void
}

const ToastContext = createContext<ToastContextValue | null>(null)

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastMessage[]>([])

  const dismiss = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id))
  }, [])

  const notify = useCallback(
    (text: string, kind: ToastKind = 'success') => {
      const id = uid('toast')
      setToasts((prev) => [...prev.slice(-3), { id, kind, text }])
      window.setTimeout(() => dismiss(id), 3400)
    },
    [dismiss],
  )

  return (
    <ToastContext.Provider value={{ notify }}>
      {children}
      <div
        aria-live="polite"
        className="fixed bottom-20 right-4 z-[90] flex flex-col gap-2 md:bottom-5 md:right-5"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            className={cn(
              'animate-pop-in flex max-w-sm items-center gap-2.5 rounded-2xl border px-4 py-3 text-sm font-medium shadow-paper-lg backdrop-blur-sm',
              t.kind === 'success' && 'border-[#c8d4c1] bg-[#f4f8f1]/95 text-[#3e5237]',
              t.kind === 'error' && 'border-[#e6c2c0] bg-[#fdf2f1]/95 text-[#8a454c]',
              t.kind === 'info' && 'border-[#ead5a1] bg-[#fcf6e5]/95 text-[#755823]',
            )}
          >
            {t.kind === 'success' && <CheckCircle2 className="h-4 w-4 shrink-0 text-[#6b7f62]" />}
            {t.kind === 'error' && <AlertCircle className="h-4 w-4 shrink-0 text-[#b86f76]" />}
            {t.kind === 'info' && <Info className="h-4 w-4 shrink-0 text-[#b88b3a]" />}
            <span className="leading-snug">{t.text}</span>
            <button
              type="button"
              onClick={() => dismiss(t.id)}
              className="ml-1 rounded-full p-0.5 opacity-60 transition hover:opacity-100"
              aria-label="Dismiss notification"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast(): ToastContextValue {
  const ctx = useContext(ToastContext)
  if (!ctx) throw new Error('useToast must be used within ToastProvider')
  return ctx
}
