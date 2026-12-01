import type { HouseholdMember } from '@/lib/db-types'
import { cn } from '@/lib/cn'

interface MemberAvatarProps {
  member: Pick<HouseholdMember, 'display_name' | 'color'> | undefined
  size?: 'sm' | 'md'
  /** Hide from screen readers when the row already names the member. */
  decorative?: boolean
  className?: string
}

const FALLBACK = '#8a847e'

/** Dark or light initial, whichever reads better on the member's stored colour. */
export function initialInk(hex: string): string {
  const m = /^#?([0-9a-f]{6})$/i.exec(hex)
  if (!m) return '#ffffff'
  const n = parseInt(m[1], 16)
  const lin = (c: number) => {
    const s = c / 255
    return s <= 0.03928 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4
  }
  const l = 0.2126 * lin((n >> 16) & 255) + 0.7152 * lin((n >> 8) & 255) + 0.0722 * lin(n & 255)
  // Contrast with white vs. with near-black ink (#1c1b1a, luminance ~0.011).
  return (1.05 / (l + 0.05) >= (l + 0.05) / 0.061) ? '#ffffff' : '#1c1b1a'
}

export function MemberAvatar({ member, size = 'md', decorative, className }: MemberAvatarProps) {
  const bg = member?.color ?? FALLBACK
  return (
    <span
      title={decorative ? undefined : member?.display_name}
      aria-hidden={decorative || undefined}
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-full font-semibold',
        size === 'sm' ? 'h-6 w-6 text-xs' : 'h-9 w-9 text-sm',
        className,
      )}
      style={{ backgroundColor: bg, color: initialInk(bg) }}
    >
      {member?.display_name.slice(0, 1) ?? '?'}
    </span>
  )
}
