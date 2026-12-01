import { formatILS } from '@/lib/money'
import type { Transfer } from './balances'

export type BalanceTone = 'positive' | 'negative' | 'neutral'

/**
 * One line about the balance, from the viewer's side. `before`, `amount` and
 * `after` let a screen wrap the amount in `.num`; `text` is the whole line
 * (screen readers, notifications, tests).
 */
export interface BalanceSentence {
  /** positive: money is coming to the viewer; negative: the viewer owes; neutral: even, or between others. */
  tone: BalanceTone
  before: string
  /** Formatted ("₪120.50"); empty when even. */
  amount: string
  after: string
  text: string
  /** The transfer behind it; none when even. */
  transfer?: Transfer
}

const EVEN = 'אתם מאוזנים'
const HEBREW_START = /^[֐-׿]/

/**
 * A one-letter Hebrew prefix (מ, ל) on a name: attached to a Hebrew name ("מדנה"),
 * with a maqaf before anything else ("מ־Dana"), so it never reads as part of a foreign word.
 */
export function prefixName(prefix: string, name: string): string {
  const trimmed = name.trim()
  return HEBREW_START.test(trimmed) ? `${prefix}${trimmed}` : `${prefix}־${trimmed}`
}

function sentence(
  tone: BalanceTone,
  before: string,
  amount: string,
  after: string,
  transfer?: Transfer,
): BalanceSentence {
  const text = [before, amount, after].filter(Boolean).join(' ').replace(/ {2,}/g, ' ').trim()
  return { tone, before, amount, after, text, transfer }
}

/**
 * The wording for one transfer as `viewerId` sees it:
 * "מגיע לך ₪X מ<name>", "עליך להעביר ₪X ל<name>", or, between two others
 * (no gendered verb), "העברה מ<from> ל<to>: ₪X".
 */
export function transferSentence(
  t: Transfer,
  viewerId: string,
  nameOf: (id: string) => string | undefined,
): BalanceSentence {
  const amount = formatILS(t.amount)
  const name = (id: string) => nameOf(id)?.trim() || 'חבר הבית'
  if (t.to === viewerId) return sentence('positive', 'מגיע לך', amount, prefixName('מ', name(t.from)), t)
  if (t.from === viewerId)
    return sentence('negative', 'עליך להעביר', amount, prefixName('ל', name(t.to)), t)
  return sentence(
    'neutral',
    `העברה ${prefixName('מ', name(t.from))} ${prefixName('ל', name(t.to))}:`,
    amount,
    '',
    t,
  )
}

/** Every transfer as a sentence, the viewer's own first; one "even" sentence when there are none. */
export function balanceSentences(
  transfers: Transfer[],
  viewerId: string,
  nameOf: (id: string) => string | undefined,
): BalanceSentence[] {
  if (transfers.length === 0) return [sentence('neutral', EVEN, '', '')]
  const mine = (t: Transfer) => (t.from === viewerId || t.to === viewerId ? 0 : 1)
  return [...transfers]
    .sort((a, b) => mine(a) - mine(b) || b.amount - a.amount)
    .map((t) => transferSentence(t, viewerId, nameOf))
}

/** The single most relevant line: the viewer's largest transfer, else the largest, else "even". */
export function balanceSentence(
  transfers: Transfer[],
  viewerId: string,
  nameOf: (id: string) => string | undefined,
): BalanceSentence {
  return balanceSentences(transfers, viewerId, nameOf)[0]
}
