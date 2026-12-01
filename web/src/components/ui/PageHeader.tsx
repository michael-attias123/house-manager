import type { ReactNode } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { cn } from '@/lib/cn'
import { BackIcon } from './Chevrons'
import { focusRing } from './tones'

export interface PageHeaderProps {
  title: ReactNode
  /** A line under the title. */
  subtitle?: ReactNode
  /** A back button: a path to go to, or `true` for the previous page (home when there is none). */
  back?: string | true
  /** The back button's accessible name. */
  backLabel?: string
  /** Buttons at the end of the row. */
  actions?: ReactNode
  className?: string
}

const backClass = cn(
  '-ms-2.5 inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-ink-2 transition-colors duration-(--dur-fast) hover:bg-surface-2 active:bg-surface-2',
  focusRing,
)

/** A page's title row (the page's h1). Not sticky itself; the layout places it. */
export function PageHeader({
  title,
  subtitle,
  back,
  backLabel = 'חזרה',
  actions,
  className,
}: PageHeaderProps) {
  return (
    <div className={cn('flex min-h-14 items-center gap-1', className)}>
      {back !== undefined && <BackButton back={back} label={backLabel} />}
      <div className="min-w-0 flex-1">
        <h1 className="truncate text-xl leading-7 font-bold text-ink">{title}</h1>
        {subtitle && <p className="truncate text-sm text-ink-2">{subtitle}</p>}
      </div>
      {actions && <div className="flex shrink-0 items-center gap-1">{actions}</div>}
    </div>
  )
}

function BackButton({ back, label }: { back: string | true; label: string }) {
  const navigate = useNavigate()
  const location = useLocation()
  const icon = <BackIcon size={24} />
  if (typeof back === 'string') {
    return (
      <Link to={back} aria-label={label} className={backClass}>
        {icon}
      </Link>
    )
  }
  return (
    <button
      type="button"
      aria-label={label}
      className={backClass}
      // The first page of a visit has no history entry to return to ('default').
      onClick={() => (location.key === 'default' ? navigate('/') : navigate(-1))}
    >
      {icon}
    </button>
  )
}
