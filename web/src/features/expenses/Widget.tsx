import { useId, useState } from 'react'
import { Plus } from 'lucide-react'
import { formatILS } from '@/lib/money'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { useHousehold } from '@/features/household/HouseholdProvider'
import { ExpenseSheet } from './components/ExpenseSheet'
import { SettleUpSheet } from './components/SettleUpSheet'
import { useBalances } from './hooks'
import { balanceSummary, withPrefix, type BalanceLine } from './lib/balanceSentence'
import { simplifyDebts } from './lib/balances'

/** Home: the balance as one sentence, with "add expense" and "settle up". */
export function ExpensesWidget() {
  const { user, memberById } = useHousehold()
  const balances = useBalances()
  const [adding, setAdding] = useState(false)
  const [settling, setSettling] = useState(false)
  const headingId = useId()
  const summary = balanceSummary(simplifyDebts(balances.data ?? {}), user.id)
  const name = (id: string) => memberById(id)?.display_name ?? 'חבר הבית'
  const [first, ...more] = summary.lines

  return (
    <section aria-labelledby={headingId}>
      <h2 id={headingId} className="sr-only">
        מאזן
      </h2>
      <Card className="space-y-4">
        {/* One line tall in every state, so nothing below moves when it loads. */}
        <div className="min-h-8" aria-live="polite" aria-busy={balances.isPending || undefined}>
          {balances.isPending ? (
            <div className="h-7 w-3/4 rounded-control bg-surface-2 motion-safe:animate-pulse" />
          ) : balances.error ? (
            <p className="text-ink-2">אי אפשר לטעון את המאזן כרגע.</p>
          ) : first ? (
            <>
              <BalanceSentence line={first} name={name} />
              {more.map((line) => (
                <p key={line.other} className="mt-1 text-sm text-ink-2">
                  <BalanceSentence line={line} name={name} small />
                </p>
              ))}
            </>
          ) : (
            <p className="text-xl leading-8 font-semibold text-ink">
              {summary.kind === 'even' ? 'אתם מאוזנים' : 'אין לך חובות פתוחים'}
            </p>
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <Button onClick={() => setAdding(true)} className="flex-1">
            <Plus size={18} aria-hidden />
            הוספת הוצאה
          </Button>
          <Button variant="secondary" onClick={() => setSettling(true)} className="flex-1">
            סגירת חשבון
          </Button>
        </div>
      </Card>
      {adding && <ExpenseSheet onClose={() => setAdding(false)} />}
      {settling && (
        <SettleUpSheet suggestion={summary.suggestion} onClose={() => setSettling(false)} />
      )}
    </section>
  )
}

function BalanceSentence({
  line,
  name,
  small,
}: {
  line: BalanceLine
  name: (id: string) => string
  small?: boolean
}) {
  const amount = (
    <span
      className={
        small ? 'num font-medium' : `num ${line.kind === 'owed' ? 'text-positive' : 'text-ink'}`
      }
    >
      {formatILS(line.amount)}
    </span>
  )
  const text =
    line.kind === 'owed' ? (
      <>
        מגיע לך {amount} {withPrefix('מ', name(line.other))}
      </>
    ) : (
      <>
        עליך להעביר {amount} {withPrefix('ל', name(line.other))}
      </>
    )
  if (small) return text
  return <p className="text-xl leading-8 font-semibold text-pretty text-ink">{text}</p>
}
