import type { KeyboardEvent } from 'react'
import { cn } from '@/lib/cn'
import { focusRing, hitArea } from './styles'

interface SegmentedProps<T extends string> {
  value: T
  onChange: (value: T) => void
  options: { value: T; label: string }[]
  className?: string
  /** 'tablist' (default) switches between views; 'radiogroup' picks a value in a form. */
  role?: 'tablist' | 'radiogroup'
  /** Names the group for screen readers when no visible label points at it. */
  'aria-label'?: string
  'aria-labelledby'?: string
}

/**
 * A row of mutually exclusive options. One Tab stop; the arrow keys move the selection
 * (in RTL, ArrowLeft goes to the next option), Home and End jump to the ends.
 */
export function Segmented<T extends string>({
  value,
  onChange,
  options,
  className,
  role = 'tablist',
  ...aria
}: SegmentedProps<T>) {
  const selected = options.findIndex((o) => o.value === value)
  const tabStop = selected === -1 ? 0 : selected
  const radio = role === 'radiogroup'

  function onKeyDown(e: KeyboardEvent<HTMLDivElement>) {
    const buttons = Array.from(e.currentTarget.children) as HTMLElement[]
    const from = buttons.findIndex((b) => b.contains(e.target as Node))
    if (from === -1 || options.length === 0) return
    const rtl = e.currentTarget.closest('[dir]')?.getAttribute('dir') === 'rtl'
    const next = from + 1
    const prev = from - 1
    let to: number | null = null
    if (e.key === 'ArrowLeft') to = rtl ? next : prev
    else if (e.key === 'ArrowRight') to = rtl ? prev : next
    else if (radio && e.key === 'ArrowDown') to = next
    else if (radio && e.key === 'ArrowUp') to = prev
    else if (e.key === 'Home') to = 0
    else if (e.key === 'End') to = options.length - 1
    if (to === null) return
    e.preventDefault()
    to = (to + options.length) % options.length
    buttons[to]?.focus()
    if (options[to].value !== value) onChange(options[to].value)
  }

  return (
    <div
      role={role}
      {...aria}
      onKeyDown={onKeyDown}
      className={cn('flex rounded-control bg-surface-2 p-1', className)}
    >
      {options.map((o, i) => {
        const isSelected = o.value === value
        return (
          <button
            key={o.value}
            type="button"
            role={radio ? 'radio' : 'tab'}
            aria-selected={radio ? undefined : isSelected}
            aria-checked={radio ? isSelected : undefined}
            tabIndex={i === tabStop ? 0 : -1}
            onClick={() => onChange(o.value)}
            className={cn(
              hitArea,
              focusRing,
              'min-h-9 flex-1 rounded-[calc(var(--radius-control)-0.25rem)] px-3 py-1.5 text-sm font-medium transition-colors duration-(--dur-fast) ease-out-soft select-none focus-visible:outline-offset-0',
              isSelected ? 'bg-accent-soft text-accent-ink' : 'text-ink-2 hover:text-ink',
            )}
          >
            {o.label}
          </button>
        )
      })}
    </div>
  )
}
