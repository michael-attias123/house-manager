import type { HTMLAttributes, ReactNode } from 'react'
import { CircleAlert, CircleCheck, Info, TriangleAlert, type LucideIcon } from 'lucide-react'
import { cn } from '@/lib/cn'
import { toneInk, toneTint } from './tones'

export type NoticeTone = 'info' | 'warning' | 'negative' | 'positive'

const defaultIcons: Record<NoticeTone, LucideIcon> = {
  info: Info,
  warning: TriangleAlert,
  negative: CircleAlert,
  positive: CircleCheck,
}

export interface NoticeProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  /** info (default) | warning | negative | positive. */
  tone?: NoticeTone
  /** A lucide icon; each tone has a default, `false` shows none. */
  icon?: LucideIcon | false
  /** A short bold lead ("כפילות?"). */
  title?: ReactNode
  children?: ReactNode
  /** Buttons or a link under the text. */
  action?: ReactNode
}

/**
 * A tinted box that explains a state: an empty allow-list, a possible duplicate, an error.
 * Static by default; pass `role="alert"` (errors) or `role="status"` when it appears in response to an action.
 */
export function Notice({
  tone = 'info',
  icon,
  title,
  children,
  action,
  className,
  ...props
}: NoticeProps) {
  const Icon = icon === false ? null : (icon ?? defaultIcons[tone])
  return (
    <div
      className={cn(
        'flex items-start gap-2.5 rounded-card p-3 text-sm text-ink',
        toneTint[tone],
        className,
      )}
      {...props}
    >
      {Icon && <Icon size={18} className={cn('mt-px shrink-0', toneInk[tone])} aria-hidden />}
      <div className="min-w-0 flex-1 space-y-1 leading-relaxed text-pretty">
        {title && <p className="font-semibold">{title}</p>}
        {children && <div>{children}</div>}
        {action && <div className="flex flex-wrap items-center gap-2 pt-1.5">{action}</div>}
      </div>
    </div>
  )
}
