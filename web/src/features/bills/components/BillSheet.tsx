import { useId, useState } from 'react'
import { Archive } from 'lucide-react'
import type { Bill, BillFrequency, BillPayment } from '@/lib/db-types'
import { addDays, formatDay, todayISO } from '@/lib/dates'
import { formatILS, parseAmount } from '@/lib/money'
import { Button } from '@/components/ui/Button'
import { Chip } from '@/components/ui/Chip'
import { EmojiIcon } from '@/components/ui/EmojiIcon'
import { Field, Input, Select } from '@/components/ui/Field'
import { ErrorBox } from '@/components/ui/Feedback'
import { IconPicker } from '@/components/ui/IconPicker'
import { Segmented } from '@/components/ui/Segmented'
import { Nums } from '@/components/ui/Nums'
import { Sheet } from '@/components/ui/Sheet'
import { Switch } from '@/components/ui/Switch'
import { ICON_CHOICES } from '@/lib/icons'
import { useHousehold } from '@/features/household/HouseholdProvider'
import { EXPENSE_CATEGORIES } from '@/features/expenses/lib/categories'
import { useArchiveBillWithUndo, useSaveBill } from '../hooks'
import { BILL_PRESETS, FREQUENCIES, type BillPreset } from '../lib/bills'

interface BillSheetProps {
  bill?: Bill
  payments: BillPayment[]
  onClose: () => void
}

export function BillSheet({ bill, payments, onClose }: BillSheetProps) {
  const { household, members, user } = useHousehold()
  const save = useSaveBill()
  const archive = useArchiveBillWithUndo()
  const iconLabelId = useId()
  const [name, setName] = useState(bill?.name ?? '')
  const [icon, setIcon] = useState(bill?.icon ?? '🧾')
  const [provider, setProvider] = useState(bill?.provider ?? '')
  const [category, setCategory] = useState(bill?.category ?? 'bills')
  const [amountType, setAmountType] = useState<'fixed' | 'variable'>(bill?.amount_type ?? 'variable')
  const [amountText, setAmountText] = useState(bill?.amount ? String(bill.amount) : '')
  const [frequency, setFrequency] = useState<BillFrequency>(bill?.frequency ?? 'monthly')
  const [nextDue, setNextDue] = useState(bill?.next_due_date ?? addDays(todayISO(), 7))
  const [paidBy, setPaidBy] = useState(bill?.paid_by_default ?? user.id)
  const [autoCreate, setAutoCreate] = useState(bill?.auto_create ?? false)
  const [error, setError] = useState<unknown>(null)

  const history = payments.filter((p) => p.bill_id === bill?.id).slice(0, 12)
  const maxPaid = Math.max(1, ...history.map((p) => Number(p.amount)))

  function applyPreset(p: BillPreset) {
    setName(p.name)
    setIcon(p.icon)
    setFrequency(p.frequency)
    setAmountType(p.amountType)
    setCategory(p.category)
  }

  async function submit() {
    setError(null)
    const amount = parseAmount(amountText)
    if (!name.trim()) return setError(new Error('צריך שם לחשבון'))
    if (amountType === 'fixed' && !amount) return setError(new Error('לחשבון קבוע צריך סכום'))
    try {
      await save.mutateAsync({
        id: bill?.id,
        household_id: household.id,
        name: name.trim(),
        provider: provider.trim() || null,
        category,
        icon,
        amount_type: amountType,
        amount,
        frequency,
        next_due_date: nextDue,
        paid_by_default: paidBy,
        auto_create: amountType === 'fixed' && autoCreate,
        notes: bill?.notes ?? null,
      })
      onClose()
    } catch (err) {
      setError(err)
    }
  }

  return (
    <Sheet
      open
      onClose={onClose}
      title={bill ? bill.name : 'חשבון חדש'}
      footer={
        <div className="flex gap-2">
          <Button className="flex-1" onClick={submit} disabled={save.isPending}>
            שמירה
          </Button>
          {bill && (
            <Button
              variant="ghost"
              loading={archive.isPending}
              onClick={async () => {
                try {
                  await archive.archive(bill)
                  onClose()
                } catch (err) {
                  setError(err)
                }
              }}
            >
              <Archive size={18} aria-hidden />
              לארכיון
            </Button>
          )}
        </div>
      }
    >
      <div className="space-y-4">
        {!bill && (
          <div
            role="group"
            aria-label="חשבונות נפוצים"
            className="-mx-5 flex gap-2 overflow-x-auto px-5 py-1"
          >
            {BILL_PRESETS.map((p) => (
              <Chip key={p.name} selected={name === p.name} onClick={() => applyPreset(p)}>
                <EmojiIcon emoji={p.icon} size={16} />
                {p.name}
              </Chip>
            ))}
          </div>
        )}
        <Field label="שם">
          {(id) => <Input id={id} value={name} onChange={(e) => setName(e.target.value)} />}
        </Field>
        <div className="space-y-1.5">
          <span id={iconLabelId} className="block text-sm font-medium text-ink-2">
            אייקון
          </span>
          <IconPicker
            choices={ICON_CHOICES.bills}
            value={icon}
            onChange={setIcon}
            aria-labelledby={iconLabelId}
          />
        </div>
        <Field label="ספק (לא חובה)">
          {(id) => (
            <Input id={id} placeholder="חברת החשמל, עיריית באר שבע..." value={provider} onChange={(e) => setProvider(e.target.value)} />
          )}
        </Field>
        <Segmented
          role="radiogroup"
          aria-label="סוג הסכום"
          value={amountType}
          onChange={setAmountType}
          options={[
            { value: 'variable', label: 'סכום משתנה' },
            { value: 'fixed', label: 'סכום קבוע' },
          ]}
        />
        <div className="grid grid-cols-2 gap-3">
          <Field label={amountType === 'fixed' ? 'סכום' : 'הערכה (לא חובה)'}>
            {(id) => (
              <Input id={id} inputMode="decimal" placeholder="₪" value={amountText} onChange={(e) => setAmountText(e.target.value)} />
            )}
          </Field>
          <Field label="תדירות">
            {(id) => (
              <Select id={id} value={frequency} onChange={(e) => setFrequency(e.target.value as BillFrequency)}>
                {FREQUENCIES.map((f) => (
                  <option key={f.value} value={f.value}>
                    {f.label}
                  </option>
                ))}
              </Select>
            )}
          </Field>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <Field label="תשלום הבא">
            {(id) => <Input id={id} type="date" value={nextDue} onChange={(e) => setNextDue(e.target.value)} />}
          </Field>
          <Field label="תשלום בדרך כלל על ידי">
            {(id) => (
              <Select id={id} value={paidBy} onChange={(e) => setPaidBy(e.target.value)}>
                {members.map((m) => (
                  <option key={m.user_id} value={m.user_id}>
                    {m.display_name}
                  </option>
                ))}
              </Select>
            )}
          </Field>
        </div>
        <Field label="קטגוריה">
          {(id) => (
            <Select id={id} value={category} onChange={(e) => setCategory(e.target.value)}>
              {EXPENSE_CATEGORIES.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.label}
                </option>
              ))}
            </Select>
          )}
        </Field>
        {amountType === 'fixed' && (
          <Switch
            checked={autoCreate}
            onCheckedChange={setAutoCreate}
            label="הוראת קבע: נרשם לבד בכל מועד"
            description='ההוצאה נכנסת להתחשבנות בתאריך התשלום, בלי ללחוץ "שולם".'
            className="rounded-control bg-surface-2 px-3"
          />
        )}

        {history.length > 0 && (
          <div className="space-y-2">
            <h3 className="font-semibold text-ink">תשלומים אחרונים</h3>
            <ul className="space-y-1.5">
              {history.map((p) => (
                <li key={p.id} className="flex items-center gap-2 text-sm">
                  <span className="w-24 shrink-0 text-ink-2">
                    <Nums text={formatDay(p.due_date)} />
                  </span>
                  <span className="h-2 flex-1 rounded-full bg-surface-2">
                    <span
                      className="block h-2 rounded-full bg-viz"
                      style={{ width: `${(Number(p.amount) / maxPaid) * 100}%` }}
                    />
                  </span>
                  <span className="num w-20 text-end">{formatILS(Number(p.amount))}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
        {error != null && <ErrorBox error={error} />}
      </div>
    </Sheet>
  )
}
