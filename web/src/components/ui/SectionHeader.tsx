import type { HTMLAttributes, MouseEventHandler, ReactNode } from 'react'
import { Link, type To } from 'react-router-dom'
import type { LucideIcon } from 'lucide-react'
import { cn } from '@/lib/cn'
import { focusRing } from './tones'

export interface SectionHeaderProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  title: ReactNode
  /** Shown after the title, LTR-isolated ("בעגלה 4"). */
  count?: number
  /** A trailing action, usually a SectionAction. */
  action?: ReactNode
  /** h2 (default) for a page section, h3 inside a card or sheet. */
  as?: 'h2' | 'h3'
  /** The heading's id, e.g. for aria-labelledby on the content below. */
  headingId?: string
}

/** The one heading style for a section inside a page: more room above it than below. */
export function SectionHeader({
  title,
  count,
  action,
  as: Heading = 'h2',
  headingId,
  className,
  ...props
}: SectionHeaderProps) {
  return (
    <div className={cn('flex items-center gap-2 px-1 pt-4 pb-2', className)} {...props}>
      <Heading
        id={headingId}
        className="min-w-0 flex-1 text-base leading-6 font-semibold text-balance text-ink"
      >
        {title}
        {count != null && (
          <>
            {' '}
            <span className="num font-normal text-ink-2">{count.toLocaleString('he-IL')}</span>
          </>
        )}
      </Heading>
      {action && <div className="-my-2.5 flex shrink-0 items-center gap-1">{action}</div>}
    </div>
  )
}

interface SectionActionBase {
  children: ReactNode
  icon?: LucideIcon
  className?: string
  'aria-label'?: string
}

export type SectionActionProps = SectionActionBase &
  ({ to: To; onClick?: never } | { onClick: MouseEventHandler<HTMLButtonElement>; to?: never })

/** A quiet text action for a SectionHeader ("הכל", "ביטול סימון"): a link with `to`, else a button. 44px tall. */
export function SectionAction({ children, icon: Icon, className, ...props }: SectionActionProps) {
  const classes = cn(
    '-me-2 inline-flex min-h-11 items-center gap-1 rounded-control px-2 text-sm font-medium text-accent-ink transition-colors duration-(--dur-fast) hover:bg-accent-soft active:bg-accent-soft',
    focusRing,
    className,
  )
  const content = (
    <>
      {Icon && <Icon size={16} className="shrink-0" aria-hidden />}
      {children}
    </>
  )
  if (props.to !== undefined) {
    return (
      <Link to={props.to} aria-label={props['aria-label']} className={classes}>
        {content}
      </Link>
    )
  }
  return (
    <button
      type="button"
      onClick={props.onClick}
      aria-label={props['aria-label']}
      className={classes}
    >
      {content}
    </button>
  )
}
