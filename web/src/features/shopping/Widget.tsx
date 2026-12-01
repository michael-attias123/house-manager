import { useId } from 'react'
import { Card } from '@/components/ui/Card'
import { ForwardIcon } from '@/components/ui/Chevrons'
import { SectionAction, SectionHeader } from '@/components/ui/SectionHeader'
import { useDefaultList, useListItems } from './hooks'

/** How many item names the home card shows before "ועוד". */
const SHOWN = 4

/** Home: how many items are on the list, the first few names, and the way to it. */
export function ShoppingWidget() {
  const list = useDefaultList()
  const items = useListItems(list.data?.id)
  const headingId = useId()
  const loading = list.isPending || (Boolean(list.data) && items.isPending)
  const open = (items.data ?? []).filter((i) => !i.checked)
  const rest = open.length - SHOWN

  return (
    <section aria-labelledby={headingId}>
      <SectionHeader
        title="רשימת קניות"
        headingId={headingId}
        count={loading ? undefined : open.length}
        action={
          <SectionAction to="/shopping">
            לרשימה
            <ForwardIcon size={16} />
          </SectionAction>
        }
      />
      {/* Two lines tall in every state, so the page does not move when it loads. */}
      <Card className="min-h-18 py-3 text-sm">
        {loading ? (
          <div aria-hidden className="space-y-2 py-1">
            <div className="h-3.5 w-3/4 rounded bg-surface-2 motion-safe:animate-pulse" />
            <div className="h-3.5 w-1/2 rounded bg-surface-2 motion-safe:animate-pulse" />
          </div>
        ) : open.length === 0 ? (
          <p className="leading-6 text-ink-2">הרשימה ריקה. מה שמוסיפים מופיע כאן ואצל כל הבית.</p>
        ) : (
          <p className="line-clamp-2 leading-6 text-ink">
            {open
              .slice(0, SHOWN)
              .map((i) => i.name)
              .join(' · ')}
            {rest > 0 && (
              <span className="text-ink-2">
                {' · '}
                ועוד <span className="num">{rest}</span>
              </span>
            )}
          </p>
        )}
      </Card>
    </section>
  )
}
