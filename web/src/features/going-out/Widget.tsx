import { useId, useMemo, type ReactNode } from 'react'
import { Card } from '@/components/ui/Card'
import { ForwardIcon } from '@/components/ui/Chevrons'
import { EmojiIcon } from '@/components/ui/EmojiIcon'
import { IconTile } from '@/components/ui/IconTile'
import { SectionAction, SectionHeader } from '@/components/ui/SectionHeader'
import { DealWhen, Distance } from './components/Labels'
import { useDeals, useLocation, useNow, useVenues } from './hooks'
import { venueKind } from './lib/kinds'
import { tonight } from './lib/tonight'

function count(n: number, one: string, many: (n: ReactNode) => ReactNode) {
  return n === 1 ? one : many(<span className="num">{n}</span>)
}

/** "הערב בבאר שבע": never asks for the location; uses it only when already allowed. */
export function GoingOutWidget() {
  const venues = useVenues()
  const deals = useDeals()
  const location = useLocation()
  const now = useNow()
  const headingId = useId()
  const summary = useMemo(
    () => tonight(venues.data ?? [], deals.data ?? [], location.origin, now),
    [venues.data, deals.data, location.origin, now],
  )
  const { active, later, pick } = summary
  const loading = venues.isPending || deals.isPending

  return (
    <section aria-labelledby={headingId}>
      <SectionHeader
        title="הערב בבאר שבע"
        headingId={headingId}
        action={
          <SectionAction to="/going-out">
            למקומות
            <ForwardIcon size={16} />
          </SectionAction>
        }
      />
      <Card className="min-h-18 space-y-2 py-3 text-sm">
        {loading ? (
          <div aria-hidden className="space-y-2 py-1">
            <div className="h-3.5 w-1/2 rounded bg-surface-2 motion-safe:animate-pulse" />
            <div className="h-3.5 w-3/4 rounded bg-surface-2 motion-safe:animate-pulse" />
          </div>
        ) : !pick ? (
          <p className="leading-6 text-ink-2">אין דילים להערב. אפשר להוסיף אחד בעמוד המקומות.</p>
        ) : (
          <>
            {(active > 0 || later > 0) && (
              <p className="text-ink-2">
                {active > 0 && count(active, 'דיל אחד פעיל עכשיו', (n) => <>{n} דילים פעילים עכשיו</>)}
                {active > 0 && later > 0 && ' · '}
                {later > 0 && count(later, 'אחד בהמשך הערב', (n) => <>{n} בהמשך הערב</>)}
              </p>
            )}
            <div className="flex items-center gap-3">
              <IconTile size="sm" icon={<EmojiIcon emoji={venueKind(pick.venue.kind).emoji} size={16} />} />
              <p className="min-w-0 flex-1 truncate">
                <span className="font-medium text-ink">{pick.venue.name}</span>
                <span className="text-ink-2">
                  {' · '}
                  {pick.deal.title}
                  {' · '}
                  {pick.window.state === 'active' ? (
                    <Distance km={pick.distanceKm} />
                  ) : (
                    <DealWhen deal={pick.deal} window={pick.window} />
                  )}
                </span>
              </p>
            </div>
          </>
        )}
      </Card>
    </section>
  )
}
