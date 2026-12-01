/** The semantic tones shared by Badge, Notice, IconTile and EmptyState. */
export type Tone = 'neutral' | 'accent' | 'positive' | 'negative' | 'warning' | 'info'

/** Soft tint with its matching ink (badges, icon tiles). */
export const softTone: Record<Tone, string> = {
  neutral: 'bg-surface-2 text-ink-2',
  accent: 'bg-accent-soft text-accent-ink',
  positive: 'bg-positive-soft text-positive',
  negative: 'bg-negative-soft text-negative',
  warning: 'bg-warning-soft text-warning',
  info: 'bg-info-soft text-info',
}

/** The tone's ink alone (an icon on a tinted surface). */
export const toneInk: Record<Tone, string> = {
  neutral: 'text-ink-2',
  accent: 'text-accent-ink',
  positive: 'text-positive',
  negative: 'text-negative',
  warning: 'text-warning',
  info: 'text-info',
}

/** The tone's tint alone (a notice, whose text stays in ink). */
export const toneTint: Record<Tone, string> = {
  neutral: 'bg-surface-2',
  accent: 'bg-accent-soft',
  positive: 'bg-positive-soft',
  negative: 'bg-negative-soft',
  warning: 'bg-warning-soft',
  info: 'bg-info-soft',
}

/** Keyboard focus, drawn inside the element so a clipping parent (a list group) keeps it. */
export const focusRingInset =
  'outline-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus'

/** Keyboard focus, drawn just outside the element. */
export const focusRing =
  'outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus'
