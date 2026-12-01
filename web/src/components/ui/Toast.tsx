import {
  createContext,
  useContext,
  useEffect,
  useEffectEvent,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react'
import { createPortal } from 'react-dom'
import { CircleAlert, CircleCheck } from 'lucide-react'
import { cn } from '@/lib/cn'
import { focusRing } from './styles'

export type ToastTone = 'neutral' | 'positive' | 'negative'

export interface ToastOptions {
  /** `positive` for a done action, `negative` for a failure. Default `neutral`. */
  tone?: ToastTone
  /** One short follow-up, such as "ביטול". Tapping it runs `onClick` and closes the toast. */
  action?: { label: string; onClick: () => void }
  /** Milliseconds on screen. Default 4000, or 6000 with an action. Paused while pointed at or focused. */
  duration?: number
}

export interface ToastApi {
  /** Shows a short message above the bottom navigation; returns its id. */
  toast: (message: string, options?: ToastOptions) => number
  /** Closes one toast, or all of them without an id. */
  dismiss: (id?: number) => void
}

interface ToastItem {
  id: number
  message: string
  tone: ToastTone
  action?: ToastOptions['action']
  duration: number
  closing: boolean
}

/** More than this and the oldest leaves. */
const MAX_VISIBLE = 3
/** Longer than the exit (--dur-base), in case `transitionend` never comes. */
const EXIT_FALLBACK_MS = 400

const ToastContext = createContext<ToastApi | null>(null)

/** `const { toast } = useToast()`, then `toast('נשמר', { tone: 'positive' })`. */
export function useToast(): ToastApi {
  const api = useContext(ToastContext)
  if (!api) throw new Error('useToast() needs a <ToastProvider> above it')
  return api
}

/** Holds the toasts and their one live region. Mounted once, at the app root. */
export function ToastProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([])
  const nextId = useRef(0)

  const api = useMemo<ToastApi>(
    () => ({
      toast(message, { tone = 'neutral', action, duration } = {}) {
        const id = ++nextId.current
        const item: ToastItem = {
          id,
          message,
          tone,
          action,
          duration: duration ?? (action ? 6000 : 4000),
          closing: false,
        }
        setItems((list) => {
          const next = [...list, item]
          let extra = next.filter((t) => !t.closing).length - MAX_VISIBLE
          return next.map((t) => (!t.closing && extra-- > 0 ? { ...t, closing: true } : t))
        })
        return id
      },
      dismiss(id) {
        setItems((list) =>
          list.map((t) => (id === undefined || t.id === id ? { ...t, closing: true } : t)),
        )
      },
    }),
    [],
  )

  const remove = (id: number) => setItems((list) => list.filter((t) => t.id !== id))

  return (
    <ToastContext.Provider value={api}>
      {children}
      {createPortal(
        // Always in the document, so screen readers are listening before the first message.
        <div
          data-toast-region
          role="status"
          aria-live="polite"
          aria-atomic="false"
          className="pointer-events-none fixed inset-x-0 bottom-(--toast-bottom) z-(--z-toast) flex flex-col items-center gap-2 px-4"
        >
          {items.map((t) => (
            <Toast
              key={t.id}
              item={t}
              onDismiss={() => api.dismiss(t.id)}
              onExited={() => remove(t.id)}
            />
          ))}
        </div>,
        document.body,
      )}
    </ToastContext.Provider>
  )
}

const toneIcon = {
  positive: <CircleCheck aria-hidden size={20} className="shrink-0 text-positive" />,
  negative: <CircleAlert aria-hidden size={20} className="shrink-0 text-negative" />,
  neutral: null,
} satisfies Record<ToastTone, ReactNode>

interface ToastProps {
  item: ToastItem
  onDismiss: () => void
  onExited: () => void
}

function Toast({ item, onDismiss, onExited }: ToastProps) {
  const { closing, duration } = item
  const [hovered, setHovered] = useState(false)
  const [focused, setFocused] = useState(false)
  const paused = hovered || focused
  const timeUp = useEffectEvent(() => onDismiss())
  const exitDone = useEffectEvent(() => onExited())

  // The timer starts over after a pause, so a message is never cut short while being read.
  useEffect(() => {
    if (closing || paused) return
    const timer = setTimeout(timeUp, duration)
    return () => clearTimeout(timer)
  }, [closing, paused, duration])

  useEffect(() => {
    if (!closing) return
    const timer = setTimeout(exitDone, EXIT_FALLBACK_MS)
    return () => clearTimeout(timer)
  }, [closing])

  return (
    <div
      onPointerEnter={() => setHovered(true)}
      onPointerLeave={() => setHovered(false)}
      onFocus={() => setFocused(true)}
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setFocused(false)
      }}
      onTransitionEnd={(e) => {
        if (closing && e.target === e.currentTarget) onExited()
      }}
      className={cn(
        'pointer-events-auto flex min-h-12 w-full max-w-lg items-center gap-3 rounded-card border border-line bg-surface py-1.5 ps-4 pe-1.5 text-ink shadow-raised',
        'transition-[opacity,translate] ease-out-soft starting:translate-y-3 starting:opacity-0',
        closing
          ? 'translate-y-3 opacity-0 duration-(--dur-base)'
          : 'translate-y-0 opacity-100 duration-(--dur-slow)',
        !item.action && 'pe-4',
      )}
    >
      {toneIcon[item.tone]}
      <p className="min-w-0 flex-1 py-1.5 text-sm font-medium">{item.message}</p>
      {item.action && (
        <button
          type="button"
          onClick={() => {
            item.action?.onClick()
            onDismiss()
          }}
          className={cn(
            focusRing,
            'min-h-11 shrink-0 rounded-control px-3 text-sm font-semibold text-accent-ink transition-colors duration-(--dur-fast) ease-out-soft hover:bg-surface-2 active:bg-surface-2',
          )}
        >
          {item.action.label}
        </button>
      )}
    </div>
  )
}
