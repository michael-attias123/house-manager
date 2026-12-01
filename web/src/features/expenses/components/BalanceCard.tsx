import { useId } from 'react'
import { HandCoins } from 'lucide-react'
import { cn } from '@/lib/cn'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Spinner } from '@/components/ui/Feedback'
import { MemberAvatar } from '@/components/ui/MemberAvatar'
import { useHousehold } from '@/features/household/HouseholdProvider'
import { useBalances } from '../hooks'
import { simplifyDebts, type Transfer } from '../lib/balances'
import { balanceSentences, type BalanceSentence } from '../lib/balanceText'

const amountTone: Record<BalanceSentence['tone'], string> = {
  positive: 'text-positive',
  negative: 'text-negative',
  neutral: 'text-ink',
}

/**
 * The balance in words, from the viewer's side ("מגיע לך ₪120 מדנה"). With
 * `onSettle`, a "סגירת חשבון" button opens the settle-up sheet for the
 * viewer's own transfer (or any transfer, when the viewer has none).
 */
export function BalanceCard({ onSettle }: { onSettle?: (t: Transfer) => void }) {
  const { memberById, user } = useHousehold()
  const balances = useBalances()
  const headingId = useId()
  const transfers = simplifyDebts(balances.data ?? {})
  const sentences = balanceSentences(
    transfers,
    user.id,
    (id) => memberById(id)?.display_name,
  )
  const settleTarget = sentences.find((s) => s.tone !== 'neutral')?.transfer ?? transfers[0]

  return (
    <Card as="section" aria-labelledby={headingId} className="space-y-4">
      <h2 id={headingId} className="sr-only">
        המאזן ביניכם
      </h2>
      {balances.isPending ? (
        <Spinner />
      ) : (
        <ul className="space-y-3" aria-live="polite">
          {sentences.map((s) => {
            const counterpart = s.transfer
              ? memberById(s.transfer.to === user.id ? s.transfer.from : s.transfer.to)
              : undefined
            return (
              <li key={s.text} className="flex items-center gap-3">
                {counterpart && s.tone !== 'neutral' && <MemberAvatar member={counterpart} />}
                <p className="min-w-0 flex-1 text-lg leading-snug text-pretty text-ink">
                  {s.before}{' '}
                  {s.amount && (
                    <span className={cn('num text-2xl font-bold', amountTone[s.tone])}>
                      {s.amount}
                    </span>
                  )}{' '}
                  {s.after}
                </p>
              </li>
            )
          })}
        </ul>
      )}
      {onSettle && settleTarget && (
        <Button variant="secondary" className="w-full" onClick={() => onSettle(settleTarget)}>
          <HandCoins size={18} aria-hidden />
          סגירת חשבון
        </Button>
      )}
    </Card>
  )
}
