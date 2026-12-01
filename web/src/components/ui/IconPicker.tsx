import { useRef, useState, type KeyboardEvent } from 'react'
import { cn } from '@/lib/cn'
import { normalizeEmoji, type IconChoice } from '@/lib/icons'
import { EmojiIcon } from './EmojiIcon'

interface IconPickerProps {
  /** ICON_CHOICES.bills or ICON_CHOICES.chores (lib/icons.ts). */
  choices: readonly IconChoice[]
  /** The stored emoji. */
  value: string | null | undefined
  /** Called with the choice's emoji, the value to store. */
  onChange: (emoji: string) => void
  'aria-label'?: string
  'aria-labelledby'?: string
  /** Name of a stored value that is not one of the choices. */
  currentLabel?: string
  className?: string
}

const same = (a: string, b: string) => normalizeEmoji(a) === normalizeEmoji(b)

/**
 * A radio group of icon buttons. It stores the same emoji values as before,
 * and a stored emoji that is not among the choices (an older row) stays as
 * the first option for as long as the picker is open, so it can be kept.
 * Arrow keys move and select, following the reading direction.
 */
export function IconPicker({
  choices,
  value,
  onChange,
  'aria-label': ariaLabel,
  'aria-labelledby': ariaLabelledBy,
  currentLabel = 'האייקון הנוכחי',
  className,
}: IconPickerProps) {
  const [original] = useState(() =>
    value && !choices.some((c) => same(c.emoji, value)) ? value : null,
  )
  const options: { emoji: string; label: string }[] =
    original && !choices.some((c) => same(c.emoji, original))
      ? [{ emoji: original, label: currentLabel }, ...choices]
      : [...choices]
  const selected = value ? options.findIndex((o) => same(o.emoji, value)) : -1
  const focusable = selected >= 0 ? selected : 0
  const buttons = useRef<(HTMLButtonElement | null)[]>([])

  function onKeyDown(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    const rtl = event.currentTarget.closest('[dir]')?.getAttribute('dir')?.toLowerCase() === 'rtl'
    let next: number
    switch (event.key) {
      case 'ArrowRight':
        next = index + (rtl ? -1 : 1)
        break
      case 'ArrowLeft':
        next = index + (rtl ? 1 : -1)
        break
      case 'ArrowDown':
        next = index + 1
        break
      case 'ArrowUp':
        next = index - 1
        break
      case 'Home':
        next = 0
        break
      case 'End':
        next = options.length - 1
        break
      default:
        return
    }
    event.preventDefault()
    next = (next + options.length) % options.length
    buttons.current[next]?.focus()
    onChange(options[next].emoji)
  }

  return (
    <div
      role="radiogroup"
      aria-label={ariaLabel}
      aria-labelledby={ariaLabelledBy}
      className={cn('flex flex-wrap gap-2', className)}
    >
      {options.map((option, index) => {
        const checked = index === selected
        return (
          <button
            key={option.emoji}
            ref={(el) => {
              buttons.current[index] = el
            }}
            type="button"
            role="radio"
            aria-checked={checked}
            aria-label={option.label}
            title={option.label}
            tabIndex={index === focusable ? 0 : -1}
            onClick={() => onChange(option.emoji)}
            onKeyDown={(event) => onKeyDown(event, index)}
            className={cn(
              'flex size-11 items-center justify-center rounded-control border transition-colors duration-(--dur-fast)',
              'focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus',
              checked
                ? 'border-accent bg-accent-soft text-accent-ink'
                : 'border-transparent bg-surface-2 text-ink-2 hover:text-ink',
            )}
          >
            <EmojiIcon emoji={option.emoji} size={22} />
          </button>
        )
      })}
    </div>
  )
}
