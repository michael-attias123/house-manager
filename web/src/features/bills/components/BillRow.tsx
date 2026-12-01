import { Check, CircleAlert } from 'lucide-react'
import type { Bill } from '@/lib/db-types'
import { relativeDay, todayISO } from '@/lib/dates'
import { formatILS } from '@/lib/money'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { EmojiIcon } from '@/components/ui/EmojiIcon'
import { IconTile } from '@/components/ui/IconTile'
import { ListRow } from '@/components/ui/ListGroup'
import { Nums } from '@/components/ui/Nums'
import { usePendingBill } from '../hooks'
import { billStatus, frequencyLabel, type BillRowStatus } from '../lib/bills'

interface BillRowProps {
  bill: Bill
  onOpen: () => void
  /** Shows a "שולם" button while the bill is due (not for standing orders). */
  onPay?: () => void
  /** Paid lately (from its payments); shown as a "שולם" badge while nothing is due. */
  paid?: boolean
}

/** A bill in a ListGroup: icon, name, how often and how much, and when it is due. */
export function BillRow({ bill, onOpen, onPay, paid = false }: BillRowProps) {
  const pending = usePendingBill(bill.id)
  const due = billStatus(bill, todayISO())
  const status: BillRowStatus =
    pending?.kind === 'paid' || (paid && due === 'upcoming') ? 'paid' : due
  const when = relativeDay(bill.next_due_date)

  const meta = [
    frequencyLabel(bill.frequency),
    bill.auto_create ? 'הוראת קבע' : null,
  ].filter(Boolean).join(' · ')

  return (
    <ListRow
      onClick={onOpen}
      leading={
        <IconTile
          icon={<EmojiIcon emoji={bill.icon || '🧾'} size={20} />}
          tone={status === 'overdue' ? 'negative' : 'neutral'}
        />
      }
      title={bill.name}
      meta={
        <>
          {bill.amount ? (
            <>
              <span className="num">
                {bill.amount_type === 'fixed' ? '' : '~'}
                {formatILS(Number(bill.amount)).replace(/\u200f/g, '')}
              </span>
              {' · '}
            </>
          ) : null}
          {meta}
        </>
      }
      trailing={<StatusBadge status={status} when={when} />}
      trailingControl={
        onPay && !bill.auto_create && status !== 'upcoming' && status !== 'paid' ? (
          <Button size="sm" variant="secondary" onClick={onPay} aria-label={`שולם: ${bill.name}`}>
            <Check size={16} aria-hidden />
            שולם
          </Button>
        ) : undefined
      }
    />
  )
}

function StatusBadge({ status, when }: { status: BillRowStatus; when: string }) {
  switch (status) {
    case 'paid':
      return (
        <Badge tone="positive" icon={Check}>
          שולם
        </Badge>
      )
    case 'overdue':
      return (
        <Badge tone="negative" icon={CircleAlert}>
          <span className="sr-only">באיחור, </span>
          <Nums text={when} />
        </Badge>
      )
    case 'due_soon':
      return (
        <Badge tone="warning">
          <Nums text={when} />
        </Badge>
      )
    default:
      return (
        <Badge>
          <Nums text={when} />
        </Badge>
      )
  }
}
