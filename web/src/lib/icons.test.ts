import { Hand, Landmark, Snowflake, WashingMachine } from 'lucide-react'
import { createSeed } from '@/demo/seed'
import { BILL_PRESETS } from '@/features/bills/lib/bills'
import { CHORE_PRESETS } from '@/features/chores/lib/chores'
import { EXPENSE_CATEGORIES } from '@/features/expenses/lib/categories'
import { DEAL_KINDS, VENUE_KINDS } from '@/features/going-out/lib/kinds'
import { SHOPPING_CATEGORIES } from '@/features/shopping/lib/categories'
import { EMOJI_ICONS, ICON_CHOICES, iconFor, normalizeEmoji } from './icons'

/** An emoji with its modifiers, or a check/cross glyph standing in for an icon. */
const EMOJI =
  /\p{Extended_Pictographic}(?:\u{FE0F}|\u{200D}\p{Extended_Pictographic}\u{FE0F}?|[\u{1F3FB}-\u{1F3FF}])*|[\u{2713}-\u{2718}]/gu
/** Pictographic code points that are text, not icons. */
const NOT_ICONS = new Set(['©', '®', '™'])

function emojiIn(text: string): string[] {
  return [...text.matchAll(EMOJI)].map((m) => m[0]).filter((e) => !NOT_ICONS.has(e))
}

const unmapped = (emoji: string[]) => [...new Set(emoji)].filter((e) => !iconFor(e))

const sources = import.meta.glob<string>(['/src/**/*.{ts,tsx}', '!/src/**/*.test.{ts,tsx}'], {
  query: '?raw',
  import: 'default',
  eager: true,
})

describe('emoji icon coverage', () => {
  it('maps every category, kind and preset', () => {
    expect(unmapped(SHOPPING_CATEGORIES.map((c) => c.emoji))).toEqual([])
    expect(unmapped(EXPENSE_CATEGORIES.map((c) => c.emoji))).toEqual([])
    expect(unmapped(BILL_PRESETS.map((p) => p.icon))).toEqual([])
    expect(unmapped(CHORE_PRESETS.map((p) => p.emoji))).toEqual([])
    expect(unmapped(VENUE_KINDS.map((k) => k.emoji))).toEqual([])
    expect(unmapped(DEAL_KINDS.map((k) => k.emoji))).toEqual([])
  })

  it('maps every icon an insight rule writes', () => {
    const rules = Object.entries(sources).filter(([path]) =>
      path.includes('/features/insights/rules/'),
    )
    expect(rules.length).toBeGreaterThan(0)
    expect(unmapped(rules.flatMap(([, text]) => emojiIn(text)))).toEqual([])
  })

  it('maps the icons stored in the demo data', () => {
    const db = createSeed(new Date('2026-11-24T12:00:00'))
    expect(unmapped(db.bills.map((b) => b.icon))).toEqual([])
    expect(unmapped(db.chores.map((c) => c.emoji))).toEqual([])
  })

  it('maps every emoji left anywhere in the source', () => {
    const found = Object.entries(sources).flatMap(([path, text]) =>
      unmapped(emojiIn(text)).map((e) => `${path}: ${e}`),
    )
    expect(found).toEqual([])
  })
})

describe('iconFor', () => {
  it('ignores variation selectors', () => {
    expect(iconFor('🏛️')).toBe(Landmark)
    expect(iconFor('🏛')).toBe(Landmark)
    expect(iconFor('❄️')).toBe(Snowflake)
    expect(iconFor('❄')).toBe(Snowflake)
  })

  it('ignores skin tones, gender signs and surrounding spaces', () => {
    expect(iconFor('👋🏽')).toBe(Hand)
    expect(iconFor(' 🧺 ')).toBe(WashingMachine)
    expect(normalizeEmoji('\u{1F3CB}\u{FE0F}\u{200D}\u{2640}\u{FE0F}')).toBe(
      normalizeEmoji('\u{1F3CB}\u{FE0F}'),
    )
    expect(iconFor('\u{1F3CB}\u{FE0F}\u{200D}\u{2640}\u{FE0F}')).toBe(iconFor('\u{1F3CB}\u{FE0F}'))
  })

  it('returns null for nothing and for an unknown value', () => {
    expect(iconFor(null)).toBeNull()
    expect(iconFor(undefined)).toBeNull()
    expect(iconFor('')).toBeNull()
    expect(iconFor('🦄')).toBeNull()
    expect(iconFor('חשמל')).toBeNull()
  })

  it('is keyed by the normalized form, one entry per emoji', () => {
    for (const key of EMOJI_ICONS.keys()) expect(normalizeEmoji(key)).toBe(key)
    // Two entries for the same emoji would let the later one win silently.
    const entries = sources['/src/lib/icons.ts'].match(/^ {2}\['/gm) ?? []
    expect(entries.length).toBe(EMOJI_ICONS.size)
  })
})

describe('ICON_CHOICES', () => {
  it.each(['bills', 'chores'] as const)('%s: mapped, labelled and unique', (kind) => {
    const choices = ICON_CHOICES[kind]
    for (const c of choices) {
      expect(c.Icon).toBe(iconFor(c.emoji))
      expect(c.label).toMatch(/^[\u{0590}-\u{05FF}][\u{0590}-\u{05FF} ]*$/u)
    }
    expect(new Set(choices.map((c) => normalizeEmoji(c.emoji))).size).toBe(choices.length)
    expect(new Set(choices.map((c) => c.label)).size).toBe(choices.length)
  })

  it('offers every preset and default with the exact stored value', () => {
    const bills = ICON_CHOICES.bills.map((c) => c.emoji)
    const chores = ICON_CHOICES.chores.map((c) => c.emoji)
    expect(bills[0]).toBe('🧾')
    expect(chores[0]).toBe('✅')
    for (const p of BILL_PRESETS) expect(bills).toContain(p.icon)
    for (const p of CHORE_PRESETS) expect(chores).toContain(p.emoji)
  })
})
