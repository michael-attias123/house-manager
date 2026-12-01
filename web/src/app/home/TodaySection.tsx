import { useRef, type ReactNode } from 'react'
import { CircleCheck } from 'lucide-react'
import { relativeDay, todayISO } from '@/lib/dates'
import { formatILS } from '@/lib/money'
import { cn } from '@/lib/cn'
import { Badge } from '@/components/ui/Badge'
import { Checkbox } from '@/components/ui/Checkbox'
import { EmojiIcon } from '@/components/ui/EmojiIcon'
import { ErrorBox } from '@/components/ui/Feedback'
import { IconTile } from '@/components/ui/IconTile'
import { ListGroup, ListRow } from '@/components/ui/ListGroup'
import { useToast } from '@/components/ui/Toast'
import { useBillPayments, useBills, usePayBill } from '@/features/bills/hooks'
import { useChores, useCompleteChore } from '@/features/chores/hooks'
import { recurrenceLabel } from '@/features/chores/lib/chores'
import { useHousehold } from '@/features/household/HouseholdProvider'
import { useDeferredCommits } from './deferredCommits'
import { todayItems, type TodayItem } from './today'

/**
 * Home: the bills and chores due today (or overdue), each ticked in place.
 * A tick waits a few seconds before it is written, so "בטל" in the toast
 * really takes it back.
 */
export function TodaySection() {
  const { user, memberById } = useHousehold()
  const bills = useBills()
  const payments = useBillPayments()
  const chores = useChores()
  const payBill = usePayBill()
  const completeChore = useCompleteChore()
  const { toast, dismiss } = useToast()
  const { pending, schedule, cancel } = useDeferredCommits()
  // The undo toast of each waiting tick, closed when the tick is taken back in the row.
  const toasts = useRef(new Map<string, number>())
  const today = todayISO()

  const loading = bills.isPending || chores.isPending
  const error = bills.error ?? chores.error
  const items = todayItems(bills.data ?? [], payments.data ?? [], chores.data ?? [], today)

  function markDone(item: TodayItem) {
    const failed = () => toast('לא נשמר. אפשר לנסות שוב', { tone: 'negative' })
    let message: string
    if (item.kind === 'bill') {
      const { bill, amount } = item
      if (amount == null) return
      message = `שולם: ${bill.name}`
      schedule(item.key, () =>
        payBill.mutate(
          { billId: bill.id, amount, paidBy: bill.paid_by_default ?? user.id, paidOn: todayISO() },
          { onError: failed },
        ),
      )
    } else {
      const { chore } = item
      message = `בוצע: ${chore.title}`
      schedule(item.key, () => completeChore.mutate({ chore }, { onError: failed }))
    }
    const id = toast(message, {
      tone: 'positive',
      action: { label: 'בטל', onClick: () => cancel(item.key) },
    })
    toasts.current.set(item.key, id)
  }

  function undo(key: string) {
    cancel(key)
    const id = toasts.current.get(key)
    if (id !== undefined) dismiss(id)
    toasts.current.delete(key)
  }

  return (
    <ListGroup
      title="היום"
      count={loading ? undefined : items.length || undefined}
      aria-busy={loading || undefined}
    >
      {loading ? (
        <>
          <SkeletonRow />
          <SkeletonRow />
        </>
      ) : error ? (
        <li className="p-3">
          <ErrorBox error={error} />
        </li>
      ) : items.length === 0 ? (
        <ListRow
          leading={<IconTile icon={CircleCheck} tone="positive" />}
          title="אין משהו שמחכה להיום"
          meta="החשבונות והמטלות מעודכנים"
        />
      ) : (
        items.map((item) => {
          const done = pending.has(item.key)
          const title = item.kind === 'bill' ? item.bill.name : item.chore.title
          const canTick = item.kind === 'chore' || (item.amount != null && !payments.isPending)
          return (
            <ListRow
              key={item.key}
              to={item.kind === 'bill' ? '/bills' : '/chores'}
              chevron={false}
              leadingControl={
                canTick ? (
                  <Checkbox
                    checked={done}
                    aria-label={
                      item.kind === 'bill' ? `סימון ${title} כשולם` : `סימון ${title} כבוצע`
                    }
                    onChange={(e) => (e.target.checked ? markDone(item) : undo(item.key))}
                    className="px-2.5"
                  />
                ) : undefined
              }
              leading={
                <IconTile
                  tone={done ? 'positive' : 'neutral'}
                  icon={
                    <EmojiIcon
                      emoji={item.kind === 'bill' ? (item.bill.icon ?? '🧾') : (item.chore.emoji ?? '✅')}
                    />
                  }
                />
              }
              title={
                <span className={cn(done && 'text-ink-3 line-through decoration-ink-3')}>{title}</span>
              }
              meta={<Meta item={item} assigneeName={assigneeName(item, memberById)} />}
              trailing={
                item.overdue && !done ? (
                  <Badge tone="negative">באיחור</Badge>
                ) : item.kind === 'bill' && item.amount == null ? (
                  <Badge>להזנת סכום</Badge>
                ) : undefined
              }
            />
          )
        })
      )}
    </ListGroup>
  )
}

function assigneeName(
  item: TodayItem,
  memberById: ReturnType<typeof useHousehold>['memberById'],
): string | undefined {
  if (item.kind !== 'chore' || item.chore.assignment === 'anyone') return undefined
  return memberById(item.chore.assignee_id)?.display_name
}

function Meta({ item, assigneeName }: { item: TodayItem; assigneeName?: string }) {
  const parts: ReactNode[] = []
  if (item.kind === 'bill') {
    if (item.amount != null) {
      parts.push(
        <span key="amount">
          {item.bill.amount_type === 'variable' ? 'בערך ' : ''}
          <span className="num">{formatILS(item.amount)}</span>
        </span>,
      )
    }
  } else {
    parts.push(assigneeName ? `באחריות ${assigneeName}` : recurrenceLabel(item.chore))
  }
  if (item.overdue) parts.push(relativeDay(item.due))
  return parts.flatMap((p, i) => (i ? [' · ', p] : [p]))
}

function SkeletonRow() {
  return (
    <li className="flex min-h-14 items-center gap-3 px-4 py-2.5" aria-hidden>
      <span className="size-5 shrink-0 rounded-[calc(var(--radius-control)/2)] bg-surface-2" />
      <span className="size-10 shrink-0 rounded-full bg-surface-2 motion-safe:animate-pulse" />
      <span className="flex-1 space-y-2">
        <span className="block h-3.5 w-2/5 rounded bg-surface-2 motion-safe:animate-pulse" />
        <span className="block h-3 w-1/4 rounded bg-surface-2 motion-safe:animate-pulse" />
      </span>
    </li>
  )
}
