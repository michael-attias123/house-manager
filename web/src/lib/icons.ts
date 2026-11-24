import {
  Baby,
  BedDouble,
  Beer,
  Broom,
  Building,
  CalendarDays,
  Can,
  CarFront,
  Carrot,
  Cat,
  Check,
  CircleCheck,
  Clapperboard,
  ClipboardCheck,
  Clock,
  Cloud,
  Coffee,
  CookingPot,
  CreditCard,
  Croissant,
  CupSoda,
  Disc3,
  Dog,
  Droplet,
  Drumstick,
  Dumbbell,
  EighthNotes,
  Flame,
  Gift,
  GraduationCap,
  Hand,
  Handshake,
  Hourglass,
  House,
  Landmark,
  Lock,
  Map as MapIcon,
  MapPin,
  Martini,
  Milk,
  Package,
  PartyPopper,
  PawPrint,
  Phone,
  PiggyBank,
  Pill,
  Pizza,
  Plane,
  PlantPot,
  ReceiptText,
  Recycle,
  Refrigerator,
  Repeat,
  Scale,
  Search,
  Shirt,
  ShieldCheck,
  ShoppingBag,
  ShoppingCart,
  ShowerHead,
  Smartphone,
  Snowflake,
  Sofa,
  Sparkles,
  SprayCan,
  Stethoscope,
  Store,
  Tag,
  ThumbsUp,
  Ticket,
  Trash,
  TreeDeciduous,
  TrendingDown,
  TrendingUp,
  TubeLotion,
  Tv,
  UserRound,
  UtensilsCrossed,
  WashingMachine,
  Wifi,
  Wrench,
  X,
  Zap,
  type LucideIcon,
} from 'lucide-react'

/**
 * Emoji → lucide icon. The app used to draw categories, kinds, bills and
 * chores with emoji; bills (`bills.icon`) and chores (`chores.emoji`) still
 * store one in the database, so the emoji stays the stored value and this map
 * gives it a drawn icon. One emoji, one icon: where an emoji means two things
 * in the app, the meaning it has in stored rows wins (🧺 is laundry, 🧊 is the
 * fridge, 🌐 is the internet bill).
 *
 * A new category, kind, preset or picker choice needs its emoji here:
 * icons.test.ts fails otherwise.
 */
const ENTRIES: readonly (readonly [string, LucideIcon])[] = [
  // Shopping departments (features/shopping/lib/categories.ts); frozen's 🧊 is
  // under chores.
  ['🥦', Carrot],
  ['🥛', Milk],
  ['🥖', Croissant],
  ['🍗', Drumstick],
  ['🥫', Can],
  ['🥤', CupSoda],
  ['🧽', SprayCan],
  ['🧴', TubeLotion],
  ['🛒', ShoppingCart],

  // Expense categories (features/expenses/lib/categories.ts).
  ['🏠', House],
  ['💡', Zap],
  ['🛋️', Sofa],
  ['🍕', Pizza],
  ['🚗', CarFront],
  ['💊', Pill],
  ['🎉', PartyPopper],
  ['✈️', Plane],
  ['🎁', Gift],
  ['🐾', PawPrint],
  ['📦', Package],

  // Bills: presets and the default (features/bills/lib/bills.ts, BillRow).
  ['🧾', ReceiptText],
  ['🏛️', Landmark],
  ['🚰', Droplet],
  ['🔥', Flame],
  ['🏢', Building],
  ['🌐', Wifi],
  ['📱', Smartphone],
  ['🛡️', ShieldCheck],
  ['🎬', Clapperboard],
  ['🎵', EighthNotes],

  // Chores: presets and the default (features/chores/lib/chores.ts, ChoreRow).
  ['✅', ClipboardCheck],
  ['🗑️', Trash],
  ['🧺', WashingMachine],
  ['🍽️', UtensilsCrossed],
  ['🧹', Broom],
  ['🚿', ShowerHead],
  ['🛏️', BedDouble],
  ['🪴', PlantPot],
  ['🧊', Refrigerator],
  ['❄️', Snowflake],

  // Going out: place and deal kinds (features/going-out/lib/kinds.ts).
  ['🍸', Martini],
  ['🍺', Beer],
  ['🍻', Beer],
  ['☕', Coffee],
  ['🎶', Disc3],
  ['📍', MapPin],
  ['📅', CalendarDays],
  // A one-off event. Not a Star: the star is "favorite" on the same screens.
  ['⭐', Ticket],
  // "כרטיס חבר" is a club credit card.
  ['💳', CreditCard],

  // Insights (features/insights/rules/*.ts).
  ['🔁', Repeat],
  ['🤝', Handshake],
  ['⚖️', Scale],
  ['🏪', Store],
  ['🏷️', Tag],
  ['📈', TrendingUp],
  ['📉', TrendingDown],
  ['👏', ThumbsUp],

  // Inline glyphs and empty states.
  ['☎️', Phone],
  ['🕒', Clock],
  ['✓', Check],
  ['👌', CircleCheck],
  ['✨', Sparkles],
  ['👋', Hand],
  ['⏳', Hourglass],
  ['👍', ThumbsUp],
  ['🛠️', Wrench],
  ['🔒', Lock],
  ['👤', UserRound],
  ['🔍', Search],
  ['🗺️', MapIcon],
  ['✕', X],

  // Picker extras (ICON_CHOICES below).
  ['📺', Tv],
  ['☁️', Cloud],
  ['🩺', Stethoscope],
  ['🏋️', Dumbbell],
  ['🎓', GraduationCap],
  ['👶', Baby],
  ['💰', PiggyBank],
  ['🍳', CookingPot],
  ['👕', Shirt],
  ['♻️', Recycle],
  ['🐕', Dog],
  ['🐈', Cat],
  ['🌳', TreeDeciduous],
  ['🔧', Wrench],

  // Near variants of the above, for what people typed into the free-text icon
  // field of older bills and chores. Any other emoji shows as text.
  ['⚡', Zap],
  ['💧', Droplet],
  ['🚙', CarFront],
  ['🏥', Stethoscope],
  ['🐶', Dog],
  ['🐱', Cat],
  ['🏦', Landmark],
  ['🏡', House],
  ['📞', Phone],
  ['📆', CalendarDays],
  ['🗓️', CalendarDays],
  ['🥕', Carrot],
  ['🍞', Croissant],
  ['🥐', Croissant],
  ['🎟️', Ticket],
  ['📶', Wifi],
  ['🛍️', ShoppingBag],
  ['🌱', PlantPot],
  ['🌿', PlantPot],
]

const VARIATION_SELECTORS = /[\u{FE0E}\u{FE0F}]/gu
const SKIN_TONES = /[\u{1F3FB}-\u{1F3FF}]/gu
const GENDER_SIGNS = /\u{200D}[\u{2640}\u{2642}]/gu

/**
 * The form an emoji is looked up by: trimmed, without variation selectors
 * (🏛️ and 🏛 are the same), skin tones (👋🏽 → 👋) or gender signs (🏋️‍♀️ → 🏋).
 */
export function normalizeEmoji(value: string): string {
  return value
    .trim()
    .replace(VARIATION_SELECTORS, '')
    .replace(SKIN_TONES, '')
    .replace(GENDER_SIGNS, '')
}

/** Keyed by `normalizeEmoji()`. */
export const EMOJI_ICONS: ReadonlyMap<string, LucideIcon> = new Map(
  ENTRIES.map(([emoji, Icon]) => [normalizeEmoji(emoji), Icon]),
)

/** The drawn icon for a stored or category emoji, or null when there is none. */
export function iconFor(emoji: string | null | undefined): LucideIcon | null {
  if (!emoji) return null
  return EMOJI_ICONS.get(normalizeEmoji(emoji)) ?? null
}

/** One option of an icon picker. `emoji` is the value stored in the database. */
export interface IconChoice {
  emoji: string
  /** Short Hebrew name: the button's accessible name. */
  label: string
  Icon: LucideIcon
}

function choice(emoji: string, label: string): IconChoice {
  // icons.test.ts checks every choice is in the map; Package only keeps a
  // missing entry from breaking the screen.
  return { emoji, label, Icon: iconFor(emoji) ?? Package }
}

/**
 * Picker choices for bills (`bills.icon`) and chores (`chores.emoji`). The
 * default and the presets come first, with the same emoji the presets store,
 * so existing rows keep their meaning.
 */
export const ICON_CHOICES: {
  readonly bills: readonly IconChoice[]
  readonly chores: readonly IconChoice[]
} = {
  bills: [
    choice('🧾', 'חשבון'),
    choice('🏠', 'דיור'),
    choice('🏛️', 'ארנונה'),
    choice('💡', 'חשמל'),
    choice('🚰', 'מים'),
    choice('🔥', 'גז'),
    choice('🏢', 'ועד בית'),
    choice('🌐', 'אינטרנט'),
    choice('📱', 'סלולר'),
    choice('🛡️', 'ביטוח'),
    choice('🎬', 'סטרימינג'),
    choice('🎵', 'מוזיקה'),
    choice('📺', 'טלוויזיה'),
    choice('☁️', 'אחסון בענן'),
    choice('🚗', 'רכב'),
    choice('🩺', 'בריאות'),
    choice('🏋️', 'חדר כושר'),
    choice('🎓', 'לימודים'),
    choice('👶', 'גן וילדים'),
    choice('🐾', 'חיות מחמד'),
    choice('💳', 'כרטיס אשראי'),
    choice('💰', 'חיסכון'),
  ],
  chores: [
    choice('✅', 'מטלה'),
    choice('🗑️', 'זבל'),
    choice('🧺', 'כביסה'),
    choice('🍽️', 'כלים'),
    choice('🧹', 'רצפה'),
    choice('🚿', 'מקלחת ושירותים'),
    choice('🛏️', 'מצעים'),
    choice('🪴', 'עציצים'),
    choice('🧊', 'מקרר'),
    choice('❄️', 'מזגן'),
    choice('🧽', 'ניקיון'),
    choice('🍳', 'בישול'),
    choice('🛒', 'קניות'),
    choice('👕', 'בגדים'),
    choice('♻️', 'מחזור'),
    choice('🐕', 'כלב'),
    choice('🐈', 'חתול'),
    choice('🌳', 'גינה'),
    choice('🔧', 'תיקונים'),
    choice('🚗', 'רכב'),
    choice('👶', 'ילדים'),
    choice('📦', 'סידורים'),
  ],
}
