import { Star } from 'lucide-react'
import { Badge } from '@/components/ui/Badge'
import { EmojiIcon } from '@/components/ui/EmojiIcon'
import { IconTile } from '@/components/ui/IconTile'
import { ListRow } from '@/components/ui/ListGroup'
import { iconFor } from '@/lib/icons'
import { dealKind, isPerk, venueKind } from '../lib/kinds'
import type { VenueItem } from '../lib/rank'
import { DealWhen, Distance, OpenLabel, openTone } from './Labels'

/**
 * A place in a list: its kind's icon, the name, whether it's open and how far, and its first deal
 * (or the club-card discount) as a badge. The whole row opens its page.
 */
export function VenueCard({
  item,
  now,
  onOpen,
}: {
  item: VenueItem
  now: Date
  onOpen: () => void
}) {
  const { venue, memberCard } = item
  const deals = item.deals.filter((d) => !isPerk(d.deal))
  const kind = venueKind(venue.kind)
  const first = deals[0]
  const more = deals.length - 1

  return (
    <ListRow
      onClick={onOpen}
      leading={
        <IconTile tone={item.favorite ? 'accent' : 'neutral'} label={kind.label}>
          <EmojiIcon emoji={kind.emoji} />
        </IconTile>
      }
      title={
        <span className="flex items-center gap-1.5">
          <span className="truncate font-medium">{venue.name}</span>
          {item.favorite && (
            <Star
              size={14}
              className="shrink-0 fill-current text-accent-ink"
              role="img"
              aria-label="במועדפים"
            />
          )}
        </span>
      }
      meta={
        // The distance first: it is short, so a long opening state is what gets cut.
        <>
          <Distance km={item.distanceKm} />
          {' · '}
          <span className={openTone(item.open)}>
            <OpenLabel open={item.open} now={now} />
          </span>
        </>
      }
      trailing={
        first ? (
          <span className="flex flex-col items-end gap-0.5">
            <Badge
              tone={first.window.state === 'active' ? 'positive' : 'neutral'}
              icon={iconFor(dealKind(first.deal.kind).emoji) ?? undefined}
              className="max-w-[9rem]"
            >
              <span className="min-w-0 truncate">{first.deal.title}</span>
            </Badge>
            <span className="text-xs text-ink-2">
              <DealWhen deal={first.deal} window={first.window} />
              {more > 0 && (
                <>
                  {' · '}
                  עוד <span className="num">{more}</span>
                </>
              )}
            </span>
          </span>
        ) : memberCard ? (
          <Badge icon={iconFor(dealKind('member_card').emoji) ?? undefined}>כרטיס חבר</Badge>
        ) : undefined
      }
    />
  )
}
