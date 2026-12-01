import type { Transfer } from './balances'

/**
 * What the home screen says about the balance, from the viewer's side.
 * - `owed`: someone owes the viewer ("מגיע לך ₪40 מיהלי").
 * - `owe`: the viewer owes someone ("עליך להעביר ₪40 ליהלי").
 * - `even`: nobody owes anybody ("אתם מאוזנים").
 * - `clear`: the viewer is square, others in the household are not.
 */
export type BalanceLine =
  | { kind: 'owed'; amount: number; other: string }
  | { kind: 'owe'; amount: number; other: string }

export interface BalanceSummary {
  kind: 'mine' | 'even' | 'clear'
  /** The viewer's transfers, largest first. Empty unless `kind` is 'mine'. */
  lines: BalanceLine[]
  /** The transfer to suggest when settling up: the viewer's largest, else the first one. */
  suggestion: Transfer | undefined
}

export function balanceSummary(transfers: Transfer[], myId: string): BalanceSummary {
  const mine = transfers
    .filter((t) => t.from === myId || t.to === myId)
    .sort((a, b) => b.amount - a.amount)
  if (mine.length > 0) {
    return {
      kind: 'mine',
      lines: mine.map((t) =>
        t.to === myId
          ? { kind: 'owed', amount: t.amount, other: t.from }
          : { kind: 'owe', amount: t.amount, other: t.to },
      ),
      suggestion: mine[0],
    }
  }
  return { kind: transfers.length ? 'clear' : 'even', lines: [], suggestion: transfers[0] }
}

const HEBREW_START = /^[֐-׿]/

/**
 * A one-letter Hebrew preposition joined to a name: "מיהלי", "ליהלי". A name
 * that does not start with a Hebrew letter gets a maqaf ("מ־Dana").
 */
export function withPrefix(prefix: 'מ' | 'ל', name: string): string {
  const trimmed = name.trim()
  return HEBREW_START.test(trimmed) ? `${prefix}${trimmed}` : `${prefix}־${trimmed}`
}
