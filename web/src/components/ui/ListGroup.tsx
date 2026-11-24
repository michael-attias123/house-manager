import { useId, type HTMLAttributes, type MouseEventHandler, type ReactNode } from 'react'
import { Link, type To } from 'react-router-dom'
import { cn } from '@/lib/cn'
import { ForwardIcon } from './Chevrons'
import { SectionHeader } from './SectionHeader'
import { focusRingInset } from './tones'

export interface ListGroupProps extends Omit<HTMLAttributes<HTMLDivElement>, 'title'> {
  /** A SectionHeader above the group; the list is labelled by it. */
  title?: ReactNode
  /** With `title`: a count after it. */
  count?: number
  /** With `title`: a trailing action (SectionAction). */
  action?: ReactNode
  /** With `title`: h2 (default) or h3. */
  headingLevel?: 'h2' | 'h3'
  /** Under the rows, inside the group (a total, a "show all"). */
  footer?: ReactNode
  /** ListRow items, or any `<li>`. */
  children: ReactNode
}

/** The one container for a list of rows: a surface with dividers between them. */
export function ListGroup({
  title,
  count,
  action,
  headingLevel,
  footer,
  children,
  className,
  'aria-label': ariaLabel,
  ...props
}: ListGroupProps) {
  const headingId = useId()
  const group = (
    <div
      className={cn(
        'overflow-hidden rounded-card border border-line bg-surface',
        !title && className,
      )}
      {...(title ? {} : props)}
    >
      <ul
        role="list"
        aria-labelledby={title ? headingId : undefined}
        aria-label={ariaLabel}
        className="divide-y divide-line"
      >
        {children}
      </ul>
      {footer && <div className="border-t border-line px-4 py-3 text-sm text-ink-2">{footer}</div>}
    </div>
  )
  if (!title) return group
  return (
    <div className={className} {...props}>
      <SectionHeader
        title={title}
        count={count}
        action={action}
        as={headingLevel}
        headingId={headingId}
      />
      {group}
    </div>
  )
}

interface ListRowContent {
  /** Decoration inside the row's tap target: an IconTile or MemberAvatar. */
  leading?: ReactNode
  title: ReactNode
  /** The secondary line. */
  meta?: ReactNode
  /** Inside the tap target, at the end: an amount, a Badge. Nothing interactive. */
  trailing?: ReactNode
  /** A separate control before the row's tap target: a checkbox, a "done" button. */
  leadingControl?: ReactNode
  /** A separate control after the row's tap target: a "שולם" button, a delete. */
  trailingControl?: ReactNode
  /** A logical "opens" chevron at the end. Default: on for links (`to`), off otherwise. */
  chevron?: boolean
  /** Rendered under the row, inside the same item (e.g. expanded details). */
  children?: ReactNode
  className?: string
  /** Overrides the accessible name, which is otherwise the row's text. Links and buttons only. */
  'aria-label'?: string
}

interface LinkRow {
  /** Makes the row a router link. */
  to: To
  replace?: boolean
  state?: unknown
  onClick?: never
  disabled?: never
}

interface ButtonRow {
  /** Makes the row a button (e.g. opens a sheet). */
  onClick: MouseEventHandler<HTMLButtonElement>
  disabled?: boolean
  to?: never
}

interface StaticRow {
  to?: never
  onClick?: never
  disabled?: never
}

export type ListRowProps = ListRowContent & (LinkRow | ButtonRow | StaticRow)

const interactiveRow = cn(
  'transition-colors duration-(--dur-fast) hover:bg-surface-2/60 active:bg-surface-2 disabled:cursor-not-allowed disabled:opacity-60',
  focusRingInset,
)

/** A row of a ListGroup: a link (`to`), a button (`onClick`) or static. At least 56px tall. */
export function ListRow(props: ListRowProps) {
  const {
    leading,
    title,
    meta,
    trailing,
    leadingControl,
    trailingControl,
    chevron,
    children,
    className,
  } = props
  const interactive = props.to !== undefined || props.onClick !== undefined
  const showChevron = chevron ?? props.to !== undefined

  const mainClass = cn(
    'flex min-w-0 flex-1 items-center gap-3 py-2.5 text-start',
    leadingControl ? 'ps-2' : 'ps-4',
    trailingControl ? 'pe-2' : 'pe-4',
    interactive && interactiveRow,
  )
  // The spaces between the parts render nothing (they sit between blocks and flex
  // items) but keep the parts apart in the row's accessible name.
  const content = (
    <>
      {leading && <span className="flex shrink-0 items-center">{leading}</span>}
      <span className="min-w-0 flex-1">
        <span className="block truncate text-ink">{title}</span>
        {meta && (
          <>
            {' '}
            <span className="block truncate text-sm text-ink-2">{meta}</span>
          </>
        )}
      </span>
      {trailing && (
        <>
          {' '}
          <span className="flex shrink-0 items-center gap-2 text-end">{trailing}</span>
        </>
      )}
      {showChevron && <ForwardIcon size={18} className="shrink-0 text-ink-3" />}
    </>
  )

  let main: ReactNode
  if (props.to !== undefined) {
    main = (
      <Link
        to={props.to}
        replace={props.replace}
        state={props.state}
        aria-label={props['aria-label']}
        className={mainClass}
      >
        {content}
      </Link>
    )
  } else if (props.onClick !== undefined) {
    main = (
      <button
        type="button"
        onClick={props.onClick}
        disabled={props.disabled}
        aria-label={props['aria-label']}
        className={mainClass}
      >
        {content}
      </button>
    )
  } else {
    main = <div className={mainClass}>{content}</div>
  }

  return (
    <li className={className}>
      <div className="flex min-h-14 items-stretch">
        {leadingControl && <div className="flex shrink-0 items-center ps-2">{leadingControl}</div>}
        {main}
        {trailingControl && (
          <div className="flex shrink-0 items-center gap-1 pe-3">{trailingControl}</div>
        )}
      </div>
      {children}
    </li>
  )
}
