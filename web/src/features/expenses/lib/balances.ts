import { fromAgorot, toAgorot } from '@/lib/money'

export interface Transfer {
  from: string
  to: string
  amount: number
}

/**
 * Turns net balances (positive = is owed money) into the fewest transfers
 * that settle everyone. With two people this is a single transfer.
 */
export function simplifyDebts(balances: Record<string, number>): Transfer[] {
  const creditors: [string, number][] = []
  const debtors: [string, number][] = []
  for (const [id, balance] of Object.entries(balances)) {
    const a = toAgorot(balance)
    if (a > 0) creditors.push([id, a])
    else if (a < 0) debtors.push([id, -a])
  }
  creditors.sort((a, b) => b[1] - a[1])
  debtors.sort((a, b) => b[1] - a[1])

  const transfers: Transfer[] = []
  let i = 0
  let j = 0
  while (i < debtors.length && j < creditors.length) {
    const amount = Math.min(debtors[i][1], creditors[j][1])
    transfers.push({ from: debtors[i][0], to: creditors[j][0], amount: fromAgorot(amount) })
    debtors[i][1] -= amount
    creditors[j][1] -= amount
    if (debtors[i][1] === 0) i++
    if (creditors[j][1] === 0) j++
  }
  return transfers
}

/** A change to members' balances (shekels per user id), e.g. from a write that has not reached the server yet. */
export type BalanceDelta = Record<string, number>

/** What removing an expense does to the balances: the payer gets back what they paid, each share is no longer owed. */
export function expenseRemovalDelta(expense: {
  amount: number | string
  paid_by: string
  expense_shares: { user_id: string; amount: number | string }[]
}): BalanceDelta {
  const delta: Record<string, number> = { [expense.paid_by]: -toAgorot(Number(expense.amount)) }
  for (const share of expense.expense_shares) {
    delta[share.user_id] = (delta[share.user_id] ?? 0) + toAgorot(Number(share.amount))
  }
  return Object.fromEntries(Object.entries(delta).map(([id, a]) => [id, fromAgorot(a)]))
}

/** What removing a settlement does: the sender's balance goes down, the receiver's up. */
export function settlementRemovalDelta(s: {
  from_user: string
  to_user: string
  amount: number | string
}): BalanceDelta {
  if (s.from_user === s.to_user) return {}
  const amount = Number(s.amount)
  return { [s.from_user]: -amount, [s.to_user]: amount }
}

/** The balances with the deltas added, exact to the agora. */
export function applyBalanceDeltas(
  balances: Record<string, number>,
  deltas: Iterable<BalanceDelta>,
): Record<string, number> {
  const agorot: Record<string, number> = Object.fromEntries(
    Object.entries(balances).map(([id, b]) => [id, toAgorot(b)]),
  )
  for (const delta of deltas) {
    for (const [id, d] of Object.entries(delta)) agorot[id] = (agorot[id] ?? 0) + toAgorot(d)
  }
  return Object.fromEntries(Object.entries(agorot).map(([id, a]) => [id, fromAgorot(a)]))
}
