import { useMemo, useState } from 'react'
import { ArrowLeftRight, Package, Plus, ReceiptText, Trash2 } from 'lucide-react'
import type { Settlement } from '@/lib/db-types'
import { formatDay, formatMonth, monthKey, todayISO } from '@/lib/dates'
import { iconFor } from '@/lib/icons'
import { formatILS } from '@/lib/money'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Chip } from '@/components/ui/Chip'
import { EmojiIcon } from '@/components/ui/EmojiIcon'
import { EmptyState, ErrorBox, Loading } from '@/components/ui/Feedback'
import { Fab } from '@/components/ui/Fab'
import { IconTile } from '@/components/ui/IconTile'
import { ListGroup, ListRow } from '@/components/ui/ListGroup'
import { useHousehold } from '@/features/household/HouseholdProvider'
import type { ExpenseWithShares } from './api'
import { BalanceCard } from './components/BalanceCard'
import { ExpenseSheet } from './components/ExpenseSheet'
import { SettleUpSheet } from './components/SettleUpSheet'
import { useDeleteSettlementWithUndo, useExpenses, useSettlements } from './hooks'
import type { Transfer } from './lib/balances'
import { prefixName } from './lib/balanceText'
import { EXPENSE_CATEGORIES, getExpenseCategory } from './lib/categories'

type Row =
  | { kind: 'expense'; date: string; created: string; expense: ExpenseWithShares }
  | { kind: 'settlement'; date: string; created: string; settlement: Settlement }

export function ExpensesPage() {
  const { user } = useHousehold()
  const expenses = useExpenses()
  const settlements = useSettlements()
  const [editing, setEditing] = useState<ExpenseWithShares | 'new' | null>(null)
  const [settling, setSettling] = useState<Transfer | 'new' | null>(null)
  const [category, setCategory] = useState<string | null>(null)

  const thisMonth = monthKey(todayISO())
  const monthStats = useMemo(() => {
    const list = (expenses.data ?? []).filter((e) => monthKey(e.expense_date) === thisMonth)
    const total = list.reduce((s, e) => s + Number(e.amount), 0)
    const mine = list.reduce(
      (s, e) => s + Number(e.expense_shares.find((sh) => sh.user_id === user.id)?.amount ?? 0),
      0,
    )
    return { total, mine, count: list.length }
  }, [expenses.data, thisMonth, user.id])

  const rows = useMemo(() => {
    const result: Row[] = (expenses.data ?? [])
      .filter((e) => !category || e.category === category)
      .map((e) => ({ kind: 'expense', date: e.expense_date, created: e.created_at, expense: e }))
    if (!category) {
      for (const s of settlements.data ?? []) {
        result.push({
          kind: 'settlement',
          date: s.settled_on,
          created: s.created_at,
          settlement: s,
        })
      }
    }
    result.sort((a, b) => b.date.localeCompare(a.date) || b.created.localeCompare(a.created))
    const byMonth = new Map<string, Row[]>()
    for (const row of result) {
      const key = monthKey(row.date)
      byMonth.set(key, [...(byMonth.get(key) ?? []), row])
    }
    return [...byMonth.entries()]
  }, [expenses.data, settlements.data, category])

  if (expenses.isPending) return <Loading />

  const filterLabel = category ? getExpenseCategory(category).label : null

  return (
    <div className="space-y-4 pb-24">
      <BalanceCard onSettle={(t) => setSettling(t)} />

      <Card as="section" aria-label="סיכום החודש" className="py-3">
        <dl className="grid grid-cols-2">
          <div className="min-w-0 pe-4">
            <dt className="text-sm text-ink-2">הוצאות הבית ב{formatMonth(thisMonth).split(' ')[0]}</dt>
            <dd className="num text-xl font-semibold text-ink">{formatILS(monthStats.total)}</dd>
          </div>
          <div className="min-w-0 border-s border-line ps-4">
            <dt className="text-sm text-ink-2">החלק שלך</dt>
            <dd className="num text-xl font-semibold text-ink">{formatILS(monthStats.mine)}</dd>
          </div>
        </dl>
        <p className="mt-2 text-sm text-ink-3">
          {monthStats.count === 0 ? (
            'עוד אין הוצאות החודש'
          ) : monthStats.count === 1 ? (
            'הוצאה אחת החודש'
          ) : (
            <>
              <span className="num">{monthStats.count}</span> הוצאות החודש
            </>
          )}
        </p>
      </Card>

      <div
        role="group"
        aria-label="סינון לפי קטגוריה"
        className="-mx-4 flex gap-2 overflow-x-auto px-4 py-1"
      >
        <Chip selected={!category} onClick={() => setCategory(null)}>
          הכל
        </Chip>
        {EXPENSE_CATEGORIES.map((c) => (
          <Chip
            key={c.id}
            selected={category === c.id}
            onClick={() => setCategory(category === c.id ? null : c.id)}
          >
            <EmojiIcon emoji={c.emoji} size={16} />
            {c.label}
          </Chip>
        ))}
      </div>

      {expenses.error && <ErrorBox error={expenses.error} />}
      {rows.length === 0 &&
        (filterLabel ? (
          <EmptyState
            icon={ReceiptText}
            tone="neutral"
            title={`אין הוצאות בקטגוריה ${filterLabel}`}
            action={
              <Button variant="secondary" onClick={() => setCategory(null)}>
                הצגת הכל
              </Button>
            }
          />
        ) : (
          <EmptyState
            icon={ReceiptText}
            title="עוד אין הוצאות"
            action={
              <Button onClick={() => setEditing('new')}>
                <Plus size={18} aria-hidden />
                הוספת הוצאה
              </Button>
            }
          >
            כל הוצאה משותפת נכנסת לכאן, והמאזן מתעדכן לבד.
          </EmptyState>
        ))}

      {rows.map(([month, monthRows]) => (
        <ListGroup key={month} title={formatMonth(month)}>
          {monthRows.map((row) =>
            row.kind === 'expense' ? (
              <ExpenseRow
                key={row.expense.id}
                expense={row.expense}
                onClick={() => setEditing(row.expense)}
              />
            ) : (
              <SettlementRow key={row.settlement.id} settlement={row.settlement} />
            ),
          )}
        </ListGroup>
      ))}

      <Fab onClick={() => setEditing('new')}>
        <Plus size={20} aria-hidden />
        הוצאה
      </Fab>

      {editing && (
        <ExpenseSheet
          expense={editing === 'new' ? undefined : editing}
          onClose={() => setEditing(null)}
        />
      )}
      {settling && (
        <SettleUpSheet
          suggestion={settling === 'new' ? undefined : settling}
          onClose={() => setSettling(null)}
        />
      )}
    </div>
  )
}

/** formatILS without its right-to-left marks, so a sign in front stays in front inside `.num`. */
function plainILS(amount: number): string {
  return formatILS(amount).replace(/\u200f/g, '')
}

const SOURCE_LABEL: Partial<Record<ExpenseWithShares['source'], string>> = {
  bill: 'חשבון קבוע',
  trip: 'קנייה',
  import: 'מ-Splitwise',
}

function ExpenseRow({ expense, onClick }: { expense: ExpenseWithShares; onClick: () => void }) {
  const { user, memberById } = useHousehold()
  const category = getExpenseCategory(expense.category)
  const myShare = Number(expense.expense_shares.find((s) => s.user_id === user.id)?.amount ?? 0)
  const iPaid = expense.paid_by === user.id
  const delta = iPaid ? Number(expense.amount) - myShare : -myShare
  const payer = iPaid
    ? 'שולם על ידך'
    : `שולם על ידי ${memberById(expense.paid_by)?.display_name ?? 'חבר הבית'}`
  const source = SOURCE_LABEL[expense.source]

  return (
    <ListRow
      onClick={onClick}
      leading={<IconTile icon={iconFor(category.emoji) ?? Package} label={category.label} />}
      title={expense.description}
      meta={[formatDay(expense.expense_date), payer, source].filter(Boolean).join(' · ')}
      trailing={
        <span className="flex flex-col items-end">
          <span className="num font-medium text-ink">{formatILS(Number(expense.amount))}</span>
          {delta > 0.004 && (
            <span className="text-xs text-positive">
              <span className="sr-only">מגיע לך </span>
              <span className="num">+{plainILS(delta)}</span>
            </span>
          )}
          {delta < -0.004 && (
            <span className="text-xs text-negative">
              <span className="sr-only">החלק שלך </span>
              <span className="num">−{plainILS(-delta)}</span>
            </span>
          )}
        </span>
      }
    />
  )
}

function SettlementRow({ settlement }: { settlement: Settlement }) {
  const { memberById } = useHousehold()
  const remove = useDeleteSettlementWithUndo()
  const name = (id: string) => memberById(id)?.display_name ?? 'חבר הבית'
  const title = `העברה ${prefixName('מ', name(settlement.from_user))} ${prefixName('ל', name(settlement.to_user))}`
  return (
    <ListRow
      leading={<IconTile icon={ArrowLeftRight} tone="positive" />}
      title={title}
      meta={[formatDay(settlement.settled_on), settlement.note].filter(Boolean).join(' · ')}
      trailing={
        <span className="num font-medium text-ink">{formatILS(Number(settlement.amount))}</span>
      }
      trailingControl={
        <Button
          variant="ghost"
          size="icon"
          aria-label={`מחיקת ה${title}`}
          onClick={() => remove(settlement)}
        >
          <Trash2 size={18} aria-hidden />
        </Button>
      }
    />
  )
}
