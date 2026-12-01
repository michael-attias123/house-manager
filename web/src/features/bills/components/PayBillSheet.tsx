import { useId, useState } from 'react'
import { Check } from 'lucide-react'
import type { Bill, BillPayment } from '@/lib/db-types'
import { formatDay, todayISO } from '@/lib/dates'
import { parseAmount } from '@/lib/money'
import { Button } from '@/components/ui/Button'
import { Field, Input } from '@/components/ui/Field'
import { ErrorBox } from '@/components/ui/Feedback'
import { Segmented } from '@/components/ui/Segmented'
import { Nums } from '@/components/ui/Nums'
import { Sheet } from '@/components/ui/Sheet'
import { useHousehold } from '@/features/household/HouseholdProvider'
import { useBillActionsWithUndo } from '../hooks'
import { suggestedAmount } from '../lib/bills'

interface PayBillSheetProps {
  bill: Bill
  payments: BillPayment[]
  onClose: () => void
}

export function PayBillSheet({ bill, payments, onClose }: PayBillSheetProps) {
  const { members, user } = useHousehold()
  const actions = useBillActionsWithUndo()
  const payerLabelId = useId()
  const suggestion = suggestedAmount(
    bill,
    payments.filter((p) => p.bill_id === bill.id),
  )
  const [amountText, setAmountText] = useState(suggestion ? String(suggestion) : '')
  const [paidBy, setPaidBy] = useState(bill.paid_by_default ?? user.id)
  const [paidOn, setPaidOn] = useState(todayISO())
  const [error, setError] = useState<unknown>(null)

  function submit() {
    const amount = parseAmount(amountText)
    if (!amount) return setError(new Error('צריך סכום'))
    actions.pay(bill, { amount, paidBy, paidOn })
    onClose()
  }

  return (
    <Sheet
      open
      onClose={onClose}
      title={`תשלום ${bill.name}`}
      footer={
        <div className="flex gap-2">
          <Button className="flex-1" onClick={submit}>
            <Check size={18} aria-hidden />
            שולם
          </Button>
          <Button
            variant="ghost"
            onClick={() => {
              actions.skip(bill)
              onClose()
            }}
          >
            דילוג על הפעם
          </Button>
        </div>
      }
    >
      <div className="space-y-4">
        <p className="text-sm text-ink-2">
          התשלום של <Nums text={formatDay(bill.next_due_date)} />. ההוצאה תיכנס להתחשבנות לפי
          החלוקה הרגילה שלכם.
        </p>
        <div className="grid grid-cols-2 gap-3">
          <Field label="סכום">
            {(id) => (
              <Input id={id} inputMode="decimal" placeholder="₪" value={amountText} onChange={(e) => setAmountText(e.target.value)} />
            )}
          </Field>
          <Field label="תאריך">
            {(id) => <Input id={id} type="date" value={paidOn} onChange={(e) => setPaidOn(e.target.value)} />}
          </Field>
        </div>
        {members.length > 1 && (
          <div className="space-y-1.5">
            <span id={payerLabelId} className="block text-sm font-medium text-ink-2">
              מי שילם?
            </span>
            <Segmented
              role="radiogroup"
              aria-labelledby={payerLabelId}
              value={paidBy}
              onChange={setPaidBy}
              options={members.map((m) => ({ value: m.user_id, label: m.display_name }))}
            />
          </div>
        )}
        {error != null && <ErrorBox error={error} />}
      </div>
    </Sheet>
  )
}
