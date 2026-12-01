import {
  useCallback,
  useEffect,
  useEffectEvent,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type ReactNode,
  type RefObject,
} from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import { cn } from '@/lib/cn'
import { Button } from './Button'

interface SheetProps {
  open: boolean
  onClose: () => void
  title: string
  children: ReactNode
  footer?: ReactNode
  /**
   * Where focus goes when the sheet opens.
   * - `'dialog'` (default): the sheet itself, so the phone keyboard stays down for sheets that are read.
   * - `'first-input'`: the first text field, select or textarea, for sheets whose main job is typing.
   * - a ref: that element.
   * An element inside that already took focus (`autoFocus`) keeps it.
   */
  initialFocus?: 'dialog' | 'first-input' | RefObject<HTMLElement | null>
}

/**
 * Bottom sheet on phones, centred dialog from `sm`. A modal: focus stays inside (Tab and Shift+Tab
 * cycle), Escape and the scrim close it, the page behind does not scroll, and focus returns to the
 * element that opened it.
 *
 * It slides in and out. Toggling `open` plays the exit and unmounts afterwards; a sheet that is
 * unmounted while open (`{editing && <Sheet open …/>}`) plays the same exit on a copy.
 */
export function Sheet({ open, ...props }: SheetProps) {
  // Stays mounted after `open` turns false until the exit motion has finished.
  const [present, setPresent] = useState(open)
  if (open && !present) setPresent(true)
  const onExited = useCallback(() => setPresent(false), [])
  if (!present) return null
  return createPortal(<SheetDialog {...props} closing={!open} onExited={onExited} />, document.body)
}

interface SheetDialogProps extends Omit<SheetProps, 'open'> {
  closing: boolean
  onExited: () => void
}

/** Longer than the exit (--dur-base), in case `transitionend` never comes. */
const EXIT_FALLBACK_MS = 400

function SheetDialog({
  onClose,
  title,
  children,
  footer,
  initialFocus = 'dialog',
  closing,
  onExited,
}: SheetDialogProps) {
  const rootRef = useRef<HTMLDivElement>(null)
  const panelRef = useRef<HTMLDivElement>(null)
  const bodyRef = useRef<HTMLDivElement>(null)
  const titleId = useId()
  // Read during the first render, before an `autoFocus` inside moves focus.
  const [opener] = useState(() => document.activeElement)
  const close = useEffectEvent(() => onClose())
  const focusInitial = useEffectEvent((panel: HTMLElement) => {
    if (panel.contains(document.activeElement)) return
    let target: HTMLElement | null = null
    if (initialFocus === 'first-input') target = panel.querySelector<HTMLElement>(TEXT_FIELDS)
    else if (typeof initialFocus === 'object') target = initialFocus.current
    ;(target ?? panel).focus({ preventScroll: true })
  })

  // Focus goes back to the opener if it is still in the sheet (or lost with it).
  const returnFocus = useEffectEvent((panel: HTMLElement) => {
    const active = document.activeElement
    if (active && active !== document.body && !panel.contains(active)) return
    if (opener instanceof HTMLElement && opener !== document.body && opener.isConnected) {
      opener.focus({ preventScroll: true })
    }
  })

  // Modal behaviour while open; undone as soon as the exit starts.
  useLayoutEffect(() => {
    const panel = panelRef.current
    if (!panel) return
    if (closing) {
      // Here rather than in the cleanup: after an update's cleanups React puts back the focus
      // it saw before the commit, which would undo it.
      returnFocus(panel)
      return
    }
    const token = {}
    openSheets.push(token)
    lockScroll()
    focusInitial(panel)

    const onKeyDown = (e: KeyboardEvent) => {
      if (openSheets.at(-1) !== token || e.defaultPrevented || e.isComposing) return
      if (e.key === 'Escape') {
        e.preventDefault()
        close()
      } else if (e.key === 'Tab') {
        trapTab(e, panel)
      }
    }
    // Focus that lands outside (a click on the page through a gap, a script) comes back.
    const onFocusIn = (e: FocusEvent) => {
      const target = e.target as Element | null
      if (openSheets.at(-1) !== token || !target || panel.contains(target)) return
      if (target.closest('[data-toast-region]')) return
      panel.focus({ preventScroll: true })
    }
    document.addEventListener('keydown', onKeyDown)
    document.addEventListener('focusin', onFocusIn)
    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.removeEventListener('focusin', onFocusIn)
      openSheets.splice(openSheets.indexOf(token), 1)
      unlockScroll()
    }
  }, [closing])

  useEffect(() => {
    if (!closing) return
    const timer = setTimeout(onExited, EXIT_FALLBACK_MS)
    return () => clearTimeout(timer)
  }, [closing, onExited])

  // Unmounted while open (the parent removed it, so no closing render came): return focus, and
  // play the exit on a copy. The copy waits a tick, so StrictMode's simulated unmount (the node
  // stays in the document) shows nothing.
  const closingRef = useRef(closing)
  useEffect(() => {
    closingRef.current = closing
  }, [closing])
  useLayoutEffect(() => {
    const root = rootRef.current
    const panel = panelRef.current
    const body = bodyRef.current
    if (!root || !panel) return
    return () => {
      if (closingRef.current) return
      returnFocus(panel)
      const scrollTop = body?.scrollTop ?? 0
      queueMicrotask(() => {
        if (!root.isConnected) playExitOnCopy(root, scrollTop)
      })
    }
  }, [])

  return (
    <div
      ref={rootRef}
      data-sheet-part="root"
      inert={closing}
      className={cn(
        'fixed inset-0 z-(--z-sheet) flex items-end justify-center sm:items-center sm:p-4',
        closing && 'pointer-events-none',
      )}
    >
      <div
        data-sheet-part="scrim"
        aria-hidden
        onClick={onClose}
        className={cn(
          'absolute inset-0 bg-scrim transition-opacity duration-(--dur-base) ease-out-soft starting:opacity-0',
          closing ? 'opacity-0' : 'opacity-100',
        )}
      />
      <div
        ref={panelRef}
        data-sheet-part="panel"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        onTransitionEnd={(e) => {
          if (closing && e.target === e.currentTarget) onExited()
        }}
        className={cn(
          'pb-safe relative flex max-h-[92dvh] w-full max-w-lg flex-col rounded-t-sheet bg-surface text-ink shadow-raised outline-none sm:max-h-[85dvh] sm:rounded-sheet',
          'transition-[translate,scale,opacity] ease-out-soft',
          'starting:translate-y-full sm:starting:translate-y-0 sm:starting:scale-95 sm:starting:opacity-0',
          closing
            ? 'translate-y-full scale-100 opacity-100 duration-(--dur-base) sm:translate-y-0 sm:scale-95 sm:opacity-0'
            : 'translate-y-0 scale-100 opacity-100 duration-(--dur-slow)',
        )}
      >
        <div className="flex items-center gap-3 ps-5 pe-3 pt-3 pb-1">
          <h2 id={titleId} className="min-w-0 flex-1 py-1 text-lg font-semibold text-balance">
            {title}
          </h2>
          <Button variant="ghost" size="icon" onClick={onClose} aria-label="סגירה">
            <X size={20} />
          </Button>
        </div>
        <div
          ref={bodyRef}
          data-sheet-part="body"
          className="flex-1 overflow-y-auto overscroll-contain px-5 pb-4"
        >
          {children}
        </div>
        {footer && <div className="border-t border-line px-5 py-3">{footer}</div>}
      </div>
    </div>
  )
}

const TEXT_FIELDS = [
  'input:not([type="hidden"],[type="checkbox"],[type="radio"],[type="button"],[type="submit"],[type="reset"],[type="file"],[type="range"],[type="color"],[type="image"]):not(:disabled)',
  'textarea:not(:disabled)',
  'select:not(:disabled)',
].join(', ')

const FOCUSABLE =
  'a[href], area[href], button, input, select, textarea, iframe, summary, [tabindex], [contenteditable]:not([contenteditable="false"])'

/** Elements Tab can reach inside `container`, in order. */
function tabbables(container: HTMLElement): HTMLElement[] {
  return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
    (el) =>
      el.tabIndex >= 0 &&
      !el.matches(':disabled') &&
      !(el instanceof HTMLInputElement && el.type === 'hidden') &&
      !el.closest('[inert]') &&
      // Not in jsdom; skips elements that are display:none, in a closed <details> or invisible.
      (typeof el.checkVisibility !== 'function' ||
        el.checkVisibility({ visibilityProperty: true })),
  )
}

/** Keeps Tab and Shift+Tab inside the panel by wrapping at either end. */
function trapTab(e: KeyboardEvent, panel: HTMLElement) {
  const items = tabbables(panel)
  if (items.length === 0) {
    e.preventDefault()
    panel.focus()
    return
  }
  const first = items[0]
  const last = items[items.length - 1]
  const active = document.activeElement
  const inside = active instanceof Node && panel.contains(active)
  if (e.shiftKey && (!inside || active === first || active === panel)) {
    e.preventDefault()
    last.focus()
  } else if (!e.shiftKey && (!inside || active === last)) {
    e.preventDefault()
    first.focus()
  }
}

/** The open sheets, newest last: only the top one answers keys. */
const openSheets: object[] = []

let scrollLocks = 0
let savedOverflow = ''

function lockScroll() {
  if (scrollLocks++ === 0) {
    savedOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
  }
}

function unlockScroll() {
  if (--scrollLocks === 0) document.body.style.overflow = savedOverflow
}

function cssTime(name: string, fallback: number): number {
  const raw = getComputedStyle(document.documentElement).getPropertyValue(name).trim()
  const value = parseFloat(raw)
  if (Number.isNaN(value)) return fallback
  return raw.endsWith('ms') ? value : raw.endsWith('s') ? value * 1000 : value
}

/** An inert copy of the sheet that slides (or fades) out over the page, then goes. */
function playExitOnCopy(root: HTMLElement, scrollTop: number) {
  if (typeof root.animate !== 'function') return
  const copy = root.cloneNode(true) as HTMLElement
  copy.inert = true
  copy.setAttribute('aria-hidden', 'true')
  copy.style.pointerEvents = 'none'
  // Under a sheet that opens in its place, above the page.
  copy.style.zIndex = 'calc(var(--z-sheet) - 1)'
  for (const el of [copy, ...copy.querySelectorAll<HTMLElement>('*')]) {
    el.removeAttribute('id')
    // CSS transitions (the enter's @starting-style among them) would outrank the animation.
    if (el.dataset.sheetPart) el.style.transition = 'none'
  }
  const panel = copy.querySelector<HTMLElement>('[data-sheet-part="panel"]')
  const scrim = copy.querySelector<HTMLElement>('[data-sheet-part="scrim"]')
  const body = copy.querySelector<HTMLElement>('[data-sheet-part="body"]')
  if (!panel || !scrim) return
  document.body.append(copy)
  if (body) body.scrollTop = scrollTop

  const options: KeyframeAnimationOptions = {
    duration: cssTime('--dur-base', 200),
    easing:
      getComputedStyle(document.documentElement).getPropertyValue('--ease-out-soft').trim() ||
      'ease-out',
    fill: 'forwards',
  }
  const wide = window.matchMedia('(min-width: 40rem)').matches
  const exit = panel.animate(
    wide
      ? [
          { opacity: 1, scale: 1 },
          { opacity: 0, scale: 0.95 },
        ]
      : [{ translate: '0 0' }, { translate: '0 100%' }],
    options,
  )
  scrim.animate([{ opacity: 1 }, { opacity: 0 }], options)
  exit.finished.then(
    () => copy.remove(),
    () => copy.remove(),
  )
}
