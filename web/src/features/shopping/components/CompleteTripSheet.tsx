import { useId, useMemo, useState } from 'react'
import { ShoppingBag } from 'lucide-react'
import { formatILS, parseAmount } from '@/lib/money'
import { Button } from '@/components/ui/Button'
import { Checkbox } from '@/components/ui/Checkbox'
import { Field, Input, Select } from '@/components/ui/Field'
import { Segmented } from '@/components/ui/Segmented'
import { Sheet } from '@/components/ui/Sheet'
import { useHousehold } from '@/features/household/HouseholdProvider'
import { useChains, useStores } from '@/features/prices/hooks'
import type { TripDraft } from '../hooks'

interface CompleteTripSheetProps {
  checkedCount: number
  onClose: () => void
  /** The page writes the trip after a short undo window. */
  onSubmit: (draft: TripDraft) => void
}

const OTHER = 'other'

export function CompleteTripSheet({ checkedCount, onClose, onSubmit }: CompleteTripSheetProps) {
  const { members, user, me, partner } = useHousehold()
  const stores = useStores()
  const chains = useChains()
  const [storeId, setStoreId] = useState<string>(OTHER)
  const [storeName, setStoreName] = useState('')
  const [total, setTotal] = useState('')
  const [paidBy, setPaidBy] = useState(user.id)
  const [addExpense, setAddExpense] = useState(true)
  const paidById = useId()

  const chainName = useMemo(
    () => new Map((chains.data ?? []).map((c) => [c.id, c.name])),
    [chains.data],
  )
  const amount = parseAmount(total)
  const store = stores.data?.find((s) => String(s.id) === storeId)

  function submit() {
    onSubmit({
      storeId: store?.id ?? null,
      storeName: store ? store.name : storeName.trim() || null,
      total: amount,
      addExpense: members.length > 1 && addExpense,
      paidBy,
    })
    onClose()
  }

  return (
    <Sheet
      open
      onClose={onClose}
      title="סיום הקנייה"
      footer={
        <Button className="w-full" onClick={submit}>
          <ShoppingBag size={18} aria-hidden />
          <span>
            סיום, <span className="num">{checkedCount}</span> {checkedCount === 1 ? 'פריט' : 'פריטים'}
          </span>
        </Button>
      }
    >
      <div className="space-y-4">
        <p className="text-sm text-ink-2">
          {checkedCount === 1 ? 'הפריט שבעגלה עובר' : 'הפריטים שבעגלה עוברים'}{' '}
          להיסטוריה, ומה שלא נקנה נשאר ברשימה.
        </p>
        <Field label="איפה הייתה הקנייה?">
          {(id) => (
            <Select id={id} value={storeId} onChange={(e) => setStoreId(e.target.value)}>
              <option value={OTHER}>אחר או לא חשוב</option>
              {(stores.data ?? []).map((s) => (
                <option key={s.id} value={s.id}>
                  {chainName.get(s.chain_id) ?? s.chain_id} · {s.name}
                </option>
              ))}
            </Select>
          )}
        </Field>
        {storeId === OTHER && (
          <Field label="שם החנות (לא חובה)">
            {(id) => <Input id={id} value={storeName} onChange={(e) => setStoreName(e.target.value)} />}
          </Field>
        )}
        <Field label="סכום הקבלה">
          {(id) => (
            <Input
              id={id}
              inputMode="decimal"
              placeholder="₪"
              value={total}
              onChange={(e) => setTotal(e.target.value)}
            />
          )}
        </Field>
        {members.length > 1 && (
          <>
            <div className="space-y-1.5">
              <span id={paidById} className="block text-sm font-medium text-ink-2">
                מי שילם?
              </span>
              <Segmented
                role="radiogroup"
                aria-labelledby={paidById}
                value={paidBy}
                onChange={setPaidBy}
                options={members.map((m) => ({ value: m.user_id, label: m.display_name }))}
              />
            </div>
            <Checkbox
              checked={addExpense}
              onChange={(e) => setAddExpense(e.target.checked)}
              className="rounded-control bg-surface-2 px-3"
              label={
                <>
                  להוסיף להתחשבנות
                  {amount ? (
                    <>
                      {' '}
                      (<span className="num">{formatILS(amount)}</span>)
                    </>
                  ) : null}
                </>
              }
              description={
                partner ? (
                  <>
                    {me?.display_name} <span className="num">{me?.default_share_pct}%</span> ·{' '}
                    {partner.display_name} <span className="num">{partner.default_share_pct}%</span>
                  </>
                ) : undefined
              }
            />
          </>
        )}
      </div>
    </Sheet>
  )
}
