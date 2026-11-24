# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
Couples and small households sharing a home in Be'er Sheva, Israel. The owners' own household uses it daily; a few
friends' and family households use it regularly too, so it has to make sense to people who didn't build it. Each
member has their own account on their own phone; a household is two (sometimes a few) people who split costs and
chores and shop together.

## Product Purpose
"ניהול הבית" keeps a shared home's running admin in one place: what to buy, who paid what and who owes whom, which
bills and chores are due, and where to go out. Success is that both partners trust the same numbers and lists
without talking them through: a balance that is always exact, a list that is current in the store, nothing due
forgotten.

## Positioning
A private, Hebrew-first household app built around one city's real data: supermarket prices from the Israeli
price-transparency files (basket comparison between Be'er Sheva stores) and the city's places and deals, next to
the everyday shared list, Splitwise-style splitting, bills and chores. No ads, no accounts with third parties, free
platforms only.

## Operating Context
- **At home, evenings:** on the couch, calm moments: adding expenses and settling up, checking bills and chores,
  planning the week's shopping. The most frequent jobs are expenses and the balance, bills and chores, and the
  shopping list.
- **In the store:** standing in a supermarket aisle with the phone in one hand, in a hurry, ticking items off the
  shopping list while the partner may be adding to it live.
- Installed as a PWA on phones (mobile first, `max-w-lg` column); a desktop browser is secondary.
- Changes by one partner show up live on the other's phone (Supabase realtime).
- Notifications (push) are per user and off by default.

## Capabilities and Constraints
- Features: shopping list (categories, quantities, multi-select, trips), basket comparison (prices), expenses and
  balances (Splitwise import), recurring bills (standing orders paid automatically), chores with rotation, insights,
  going out (places, deals, favorites, AI-assisted deal import), household settings, notifications, admin
  (allowed emails, households, suggestions, ingest runs).
- Hebrew only, right to left. Copy is gender-neutral (rephrase rather than "עשה/תה").
- Money is exact to the agora; numbers are shown LTR-isolated inside Hebrew text.
- Light and dark follow the phone's setting.
- A demo build (`pnpm build:demo`) runs without a backend on invented sample data; it names no real business.
- Privacy: telemetry is allow-listed and never carries names, amounts, item names or Hebrew text.
- Undecided: whether the app should ever support languages other than Hebrew.

## Brand Commitments
- Name: "ניהול הבית" (short name "הבית").
- Voice: plain, warm, short Hebrew; gender-neutral; no exclamation-heavy celebration.

## Evidence on Hand
- The working app and its demo build (`web/`, `web/src/demo/seed.ts` sample data).
- No logo, illustrations, photography, testimonials or usage statistics exist; none may be invented.

## Product Principles
1. Shared truth first: both partners must see the same exact numbers and lists, live.
2. The frequent path is the short path: adding an expense, ticking an item, marking a bill paid take one or two taps.
3. Calm, not noisy: the app reminds without nagging; nothing is urgent unless it is due.
4. Usable one-handed in a hurry, readable on the couch at night.
5. Private by default: nothing about the household leaves it.

## Accessibility & Inclusion
WCAG 2.2 AA: text contrast 4.5:1 in light and dark, touch targets at least 44px, visible focus, reduced motion
respected, screen-reader labels in Hebrew.
