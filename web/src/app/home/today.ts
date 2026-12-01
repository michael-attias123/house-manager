import type { Bill, BillPayment, Chore } from '@/lib/db-types'
import type { ISODate } from '@/lib/dates'
import { suggestedAmount } from '@/features/bills/lib/bills'
import { isDueBy } from '@/features/chores/lib/chores'

export type TodayItem =
  | {
      kind: 'bill'
      key: string
      bill: Bill
      due: ISODate
      overdue: boolean
      /** What a tap pays; null when there is nothing to go on (a variable bill never paid). */
      amount: number | null
    }
  | { kind: 'chore'; key: string; chore: Chore; due: ISODate; overdue: boolean }

/**
 * What the home screen lists under "היום": bills due today or earlier (not
 * standing orders, which pay themselves) and chores due today or earlier.
 * Oldest first; on the same day bills before chores.
 */
export function todayItems(
  bills: Bill[],
  payments: BillPayment[],
  chores: Chore[],
  today: ISODate,
): TodayItem[] {
  const items: TodayItem[] = []
  for (const bill of bills) {
    if (!bill.active || bill.auto_create || bill.next_due_date > today) continue
    const history = payments.filter((p) => p.bill_id === bill.id)
    items.push({
      kind: 'bill',
      key: `bill:${bill.id}`,
      bill,
      due: bill.next_due_date,
      overdue: bill.next_due_date < today,
      amount: suggestedAmount(bill, history),
    })
  }
  for (const chore of chores) {
    if (!chore.active || !isDueBy(chore, today)) continue
    items.push({
      kind: 'chore',
      key: `chore:${chore.id}`,
      chore,
      due: chore.next_due,
      overdue: chore.next_due < today,
    })
  }
  const rank = (i: TodayItem) => (i.kind === 'bill' ? 0 : 1)
  const title = (i: TodayItem) => (i.kind === 'bill' ? i.bill.name : i.chore.title)
  return items.sort(
    (a, b) => a.due.localeCompare(b.due) || rank(a) - rank(b) || title(a).localeCompare(title(b), 'he'),
  )
}
