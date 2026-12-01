import { useCallback, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { Hourglass, PartyPopper, ThumbsUp, type LucideIcon } from 'lucide-react'
import type { SuggestionStatus } from '@/lib/db-types'
import { cn } from '@/lib/cn'
import { BackIcon } from '@/components/ui/Chevrons'
import { EmptyState, ErrorBox, Loading } from '@/components/ui/Feedback'
import { ListGroup } from '@/components/ui/ListGroup'
import { Segmented } from '@/components/ui/Segmented'
import { useToast } from '@/components/ui/Toast'
import { DealForm } from '@/components/going-out/DealForm'
import { VenueForm } from '@/components/going-out/VenueForm'
import { SuggestionItem } from './components/SuggestionItem'
import {
  useDeleteDeal,
  useDeleteVenue,
  useLocation,
  useMySuggestions,
  useUndoableRemove,
  useUpdateDeal,
  useUpdateVenue,
  useVenues,
} from './hooks'
import { draftFromDeal, type DealFields } from './lib/draft'
import { groupByStatus, mySuggestions, STATUSES, type MySuggestion } from './lib/mine'
import { venueDraftFrom, type VenueFields } from './lib/venueDraft'

const TAB_LABELS: Record<SuggestionStatus, string> = {
  pending: 'ממתינות',
  approved: 'אושרו',
  rejected: 'לא אושרו',
}

const EMPTY: Record<SuggestionStatus, { icon: LucideIcon; title: string; text: string }> = {
  pending: {
    icon: Hourglass,
    title: 'אין הצעות שממתינות לאישור',
    text: 'דיל או מקום שמוסיפים בלאן יוצאים מופיעים כאן עד שמנהלי האפליקציה עוברים עליהם.',
  },
  approved: {
    icon: PartyPopper,
    title: 'עוד אין הצעות שאושרו',
    text: 'הצעה שאושרה מופיעה בלאן יוצאים לכל מי שמשתמש באפליקציה.',
  },
  rejected: {
    icon: ThumbsUp,
    title: 'אין הצעות שלא אושרו',
    text: 'אם הצעה לא תאושר, היא תופיע כאן עם תגובת המנהל, ואפשר יהיה לתקן ולשלוח שוב.',
  },
}

const backLink = cn(
  '-ms-2.5 inline-flex min-h-11 items-center gap-1 rounded-control pe-3 ps-1.5 text-sm font-medium text-ink-2 transition-colors duration-(--dur-fast) hover:bg-surface-2 hover:text-ink',
  'outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus',
)

/** "ההצעות שלי" (from Settings): the household's deals and places by status, with the admin's replies. */
export function MySuggestionsPage() {
  const mine = useMySuggestions()
  const venues = useVenues()
  const location = useLocation()
  const updateDeal = useUpdateDeal()
  const updateVenue = useUpdateVenue()
  const [params, setParams] = useSearchParams()
  const tab = STATUSES.find((s) => s === params.get('tab')) ?? 'pending'
  const [editing, setEditing] = useState<MySuggestion | null>(null)
  const deleteDeal = useDeleteDeal()
  const deleteVenue = useDeleteVenue()
  const removed = useUndoableRemove<string>()
  const { toast } = useToast()
  const notify = (message: string) => toast(message, { tone: 'positive' })

  const groups = useMemo(
    () =>
      groupByStatus(
        mine.data
          ? mySuggestions(mine.data, venues.data ?? []).filter((s) => !removed.hidden.has(s.key))
          : [],
      ),
    [mine.data, venues.data, removed.hidden],
  )

  const showTab = useCallback(
    (value: SuggestionStatus) => setParams({ tab: value }, { replace: true }),
    [setParams],
  )
  // Stable: a Sheet re-focuses its first field when onClose changes.
  const close = useCallback(() => setEditing(null), [])

  /** After a save: a rejected one is waiting again, so that's where it is now. */
  function saved(item: MySuggestion) {
    setEditing(null)
    if (item.status === 'rejected') {
      notify('נשלח שוב לאישור')
      showTab('pending')
    } else notify('השינויים נשמרו')
  }

  /** Waits a few seconds behind "בטל" before the delete goes out. */
  function remove(item: MySuggestion) {
    if (item.deal) {
      const id = item.deal.id
      removed.remove(item.key, 'ההצעה נמחקה', () => deleteDeal.mutateAsync(id))
    } else if (item.venue) {
      const id = item.venue.id
      removed.remove(item.key, 'המקום נמחק עם הדילים שלו', () => deleteVenue.mutateAsync(id))
    }
  }

  if (mine.isPending) return <Loading />

  const list = groups[tab]
  const empty = EMPTY[tab]

  return (
    <div className="space-y-3">
      {/* The page's title is the shell's h1; the way back sits under it, like PageHeader's back button. */}
      <Link to="/settings" className={backLink}>
        <BackIcon size={20} />
        הגדרות
      </Link>

      <Segmented
        role="radiogroup"
        aria-label="מצב ההצעות"
        value={tab}
        onChange={showTab}
        options={STATUSES.map((s) => ({
          value: s,
          label: `${TAB_LABELS[s]} (${groups[s].length})`,
        }))}
        className="[&>button]:px-2 [&>button]:whitespace-nowrap"
      />

      {mine.error && <ErrorBox error={mine.error} />}

      {list.length === 0 ? (
        <EmptyState icon={empty.icon} title={empty.title}>
          {empty.text}
        </EmptyState>
      ) : (
        <ListGroup aria-label={TAB_LABELS[tab]}>
          {list.map((item) => (
            <SuggestionItem
              key={item.key}
              item={item}
              onEdit={() => setEditing(item)}
              onDelete={() => remove(item)}
            />
          ))}
        </ListGroup>
      )}

      {editing?.deal && (
        <DealForm
          key={editing.key}
          mode="edit"
          status={editing.status}
          venues={venues.data ?? []}
          place={editing.venue ?? undefined}
          initial={draftFromDeal(editing.deal)}
          onClose={close}
          onSubmit={(fields: DealFields) =>
            updateDeal.mutateAsync({ id: editing.deal!.id, fields }).then(() => saved(editing))
          }
        />
      )}
      {editing && !editing.deal && editing.venue && (
        <VenueForm
          key={editing.key}
          mode="edit"
          status={editing.status}
          venues={venues.data ?? []}
          location={location}
          initial={venueDraftFrom(editing.venue)}
          onClose={close}
          onSubmit={(fields: VenueFields) =>
            updateVenue.mutateAsync({ id: editing.venue!.id, fields }).then(() => saved(editing))
          }
        />
      )}
    </div>
  )
}
