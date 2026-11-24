import type { HTMLAttributes } from 'react'
import type { LucideIcon } from 'lucide-react'
import { cn } from '@/lib/cn'
import { softTone, type Tone } from './tones'

export type BadgeSize = 'sm' | 'md'

const sizes: Record<BadgeSize, { box: string; icon: number }> = {
  sm: { box: 'gap-1 px-2 py-0.5 text-xs', icon: 12 },
  md: { box: 'gap-1.5 px-2.5 py-1 text-sm', icon: 14 },
}

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  /** neutral (default) | accent | positive | negative | warning | info. */
  tone?: Tone
  /** sm (default, inside rows) | md. */
  size?: BadgeSize
  /** An optional leading lucide icon. */
  icon?: LucideIcon
}

/** A short status label: "בעוד 3 ימים", "באיחור", "ממתין". Not interactive; for a toggle use Chip. */
export function Badge({
  tone = 'neutral',
  size = 'sm',
  icon: Icon,
  className,
  children,
  ...props
}: BadgeProps) {
  const s = sizes[size]
  return (
    <span
      className={cn(
        'inline-flex shrink-0 items-center rounded-full font-medium whitespace-nowrap',
        s.box,
        softTone[tone],
        className,
      )}
      {...props}
    >
      {Icon && <Icon size={s.icon} className="shrink-0" aria-hidden />}
      {children}
    </span>
  )
}
