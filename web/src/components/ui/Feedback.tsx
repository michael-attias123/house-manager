import type { ReactNode } from 'react'
import { Loader2 } from 'lucide-react'
import { cn } from '@/lib/cn'
import { IconTile, type IconSource } from './IconTile'
import { Notice } from './Notice'
import type { Tone } from './tones'

export function Spinner({ className }: { className?: string }) {
  return <Loader2 className={cn('animate-spin text-ink-3', className)} size={20} aria-hidden />
}

export function Loading() {
  return (
    <div className="flex justify-center py-12" role="status" aria-label="בטעינה">
      <Spinner />
    </div>
  )
}

export function ErrorBox({ error, className }: { error: unknown; className?: string }) {
  const message = error instanceof Error ? error.message : String(error)
  return (
    <Notice tone="negative" role="alert" className={className}>
      {message}
    </Notice>
  )
}

interface EmptyStateProps {
  /** A lucide component (`Receipt`) or a rendered icon. A string (an emoji) still renders, for older callers. */
  icon?: IconSource
  title: ReactNode
  children?: ReactNode
  /** A button or link under the text. */
  action?: ReactNode
  /** The icon circle's tone; accent by default. */
  tone?: Tone
  className?: string
}

export function EmptyState({
  icon,
  title,
  children,
  action,
  tone = 'accent',
  className,
}: EmptyStateProps) {
  const hasIcon = icon != null && icon !== false && icon !== ''
  return (
    <div className={cn('flex flex-col items-center gap-2 px-6 py-10 text-center', className)}>
      {hasIcon && <IconTile size="lg" tone={tone} icon={icon} className="mb-1" />}
      <p className="font-semibold text-balance text-ink">{title}</p>
      {children && <div className="max-w-[36ch] text-sm text-pretty text-ink-2">{children}</div>}
      {action && <div className="mt-2 flex flex-wrap justify-center gap-2">{action}</div>}
    </div>
  )
}
