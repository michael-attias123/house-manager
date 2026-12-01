import { useState } from 'react'
import { Plus, ReceiptText } from 'lucide-react'
import type { Bill } from '@/lib/db-types'
import { todayISO } from '@/lib/dates'
import { formatILS } from '@/lib/money'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { EmptyState, ErrorBox, Loading } from '@/components/ui/Feedback'
import { Fab } from '@/components/ui/Fab'
import { ListGroup } from '@/components/ui/ListGroup'
import { useHousehold } from '@/features/household/HouseholdProvider'
import { BillRow } from './components/BillRow'
import { BillSheet } from './components/BillSheet'
import { PayBillSheet } from './components/PayBillSheet'
import { useBillActionsWithUndo, useBillPayments, useBills } from './hooks'
import { billStatus, canQuickPay, monthlyCost, recentlyPaid } from './lib/bills'

export function BillsPage() {
  const { user } = useHousehold()
  const bills = useBills()
  const payments = useBillPayments()
  const actions = useBillActionsWithUndo()
  const [editing, setEditing] = useState<Bill | 'new' | null>(null)
  const [paying, setPaying] = useState<Bill | null>(null)

  if (bills.isPending) return <Loading />
  const today = todayISO()
  const list = bills.data ?? []
  const paymentList = payments.data ?? []
  const fixedMonthly = list
    .filter((b) => b.amount_type === 'fixed')
    .reduce((s, b) => s + monthlyCost(b), 0)
  const estimatedMonthly = list.reduce((s, b) => s + monthlyCost(b), 0)
  const due = list.filter((b) => billStatus(b, today) !== 'upcoming')
  const later = list.filter((b) => billStatus(b, today) === 'upcoming')

  // A fixed bill is paid in one tap (with undo); anything else asks for the amount.
  function pay(bill: Bill) {
    if (canQuickPay(bill)) {
      actions.pay(bill, {
        amount: Number(bill.amount),
        paidBy: bill.paid_by_default ?? user.id,
        paidOn: today,
      })
    } else {
      setPaying(bill)
    }
  }

  const row = (bill: Bill) => (
    <BillRow
      key={bill.id}
      bill={bill}
      paid={recentlyPaid(bill, paymentList, today)}
      onOpen={() => setEditing(bill)}
      onPay={() => pay(bill)}
    />
  )

  return (
    <div className="space-y-4 pb-24">
      {list.length > 0 && (
        <Card as="section" aria-label="עלות חודשית" className="py-3">
          <dl className="grid grid-cols-2">
            <div className="min-w-0 pe-4">
              <dt className="text-sm text-ink-2">קבועות לחודש</dt>
              <dd className="num text-xl font-semibold text-ink">
                {formatILS(Math.round(fixedMonthly))}
              </dd>
            </div>
            <div className="min-w-0 border-s border-line ps-4">
              <dt className="text-sm text-ink-2">כולל הערכות</dt>
              <dd className="num text-xl font-semibold text-ink">
                ~{formatILS(Math.round(estimatedMonthly)).replace(/\u200f/g, '')}
              </dd>
            </div>
          </dl>
        </Card>
      )}
      {bills.error && <ErrorBox error={bills.error} />}
      {list.length === 0 ? (
        <EmptyState
          icon={ReceiptText}
          title="עוד אין חשבונות"
          action={
            <Button onClick={() => setEditing('new')}>
              <Plus size={18} aria-hidden />
              הוספת חשבון
            </Button>
          }
        >
          מוסיפים ארנונה, חשמל, שכירות ומנויים, ומקבלים תזכורת לפני כל תשלום.
        </EmptyState>
      ) : (
        <>
          {due.length > 0 && (
            <ListGroup title="לתשלום" count={due.length}>
              {due.map(row)}
            </ListGroup>
          )}
          {later.length > 0 && (
            <ListGroup title={due.length > 0 ? 'בהמשך' : 'החשבונות'}>{later.map(row)}</ListGroup>
          )}
        </>
      )}
      <Fab onClick={() => setEditing('new')}>
        <Plus size={20} aria-hidden />
        חשבון
      </Fab>
      {editing && (
        <BillSheet
          bill={editing === 'new' ? undefined : editing}
          payments={paymentList}
          onClose={() => setEditing(null)}
        />
      )}
      {paying && (
        <PayBillSheet bill={paying} payments={paymentList} onClose={() => setPaying(null)} />
      )}
    </div>
  )
}
