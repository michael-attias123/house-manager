import { createElement } from 'react'
import { cn } from '@/lib/cn'
import { iconFor } from '@/lib/icons'

interface EmojiIconProps {
  /** A stored or category emoji ('🏛️', '🧺', ...). */
  emoji: string | null | undefined
  /** Width and height in px. */
  size?: number
  strokeWidth?: number
  /** Accessible name. Without one the icon is decorative (aria-hidden). */
  label?: string
  className?: string
}

/**
 * Draws an emoji value as its lucide icon (lib/icons.ts). An emoji with no
 * mapping, such as one typed into an older bill or chore, shows as text in a
 * box of the same size, so rows stay aligned. Nothing for an empty value.
 */
export function EmojiIcon({ emoji, size = 20, strokeWidth = 2, label, className }: EmojiIconProps) {
  const a11y = label
    ? ({ role: 'img', 'aria-label': label } as const)
    : ({ 'aria-hidden': true } as const)
  // createElement rather than JSX: the icon comes from a module-level map, which
  // the static-components lint can't see through a function call.
  const icon = iconFor(emoji)
  if (icon) {
    return createElement(icon, { size, strokeWidth, className: cn('shrink-0', className), ...a11y })
  }
  const text = firstGrapheme(emoji ?? '')
  if (!text) return null
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center justify-center overflow-hidden leading-none',
        className,
      )}
      style={{ width: size, height: size, fontSize: Math.round(size * 0.85) }}
      {...a11y}
    >
      {text}
    </span>
  )
}

/** The first user-perceived character: a ZWJ sequence stays whole, a typed word shows its first letter. */
function firstGrapheme(value: string): string {
  const text = value.trim()
  if (!text) return ''
  if (typeof Intl !== 'undefined' && typeof Intl.Segmenter === 'function') {
    const [first] = new Intl.Segmenter(undefined, { granularity: 'grapheme' }).segment(text)
    return first?.segment ?? ''
  }
  return Array.from(text)[0] ?? ''
}
