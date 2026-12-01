import { useCallback, useMemo, useState, type ReactNode } from 'react'
import { Map as MapIcon, Plus } from 'lucide-react'
import type { Venue, VenueDeal } from '@/lib/db-types'
import { Button } from '@/components/ui/Button'
import { EmptyState, ErrorBox, Loading } from '@/components/ui/Feedback'
import { Fab } from '@/components/ui/Fab'
import { ListGroup } from '@/components/ui/ListGroup'
import { Notice } from '@/components/ui/Notice'
import { SectionAction, SectionHeader } from '@/components/ui/SectionHeader'
import { useToast } from '@/components/ui/Toast'
import { DealForm } from '@/components/going-out/DealForm'
import { VenueForm } from '@/components/going-out/VenueForm'
import { useIsAdmin } from '@/features/admin/hooks'
import { FilterChips } from './components/FilterChips'
import { ImportDealsSheet } from './components/ImportDealsSheet'
import { LocationBar } from './components/LocationBar'
import { SearchBar } from './components/SearchBar'
import { VenueCard } from './components/VenueCard'
import { VenueSheet } from './components/VenueSheet'
import {
  useAddDeal,
  useAddVenue,
  useAdminDeleteDeal,
  useAdminHideVenue,
  useAdminUpdateDeal,
  useAdminUpdateVenue,
  useDeals,
  useFavorites,
  useLocation,
  useNow,
  useToggleFavorite,
  useUndoableRemove,
  useUndoToast,
  useVenues,
} from './hooks'
import { draftFromDeal, emptyDraft, type DealDraft, type DealFields } from './lib/draft'
import { buildSections, NO_FILTERS, type Filters, type VenueItem } from './lib/rank'
import { searchItems } from './lib/search'
import { emptyVenueDraft, venueDraftFrom, type VenueFields } from './lib/venueDraft'

const PAGE = 20
const SAVED = 'נשמר לבית שלכם ונשלח לאישור. אחרי אישור יופיע לכולם.'
const SAVED_LATER = 'מופיע אצלכם כבר עכשיו, ואחרי אישור יופיע לכולם.'

/** What is open on top of the list; one sheet at a time. */
type Panel =
  | { type: 'venue'; id: number }
  /** `back`: the place page to return to. `deal`: an admin editing it. */
  | { type: 'deal'; draft: DealDraft; deal?: VenueDeal; back?: number }
  /** `draft`: the deal form it was opened from, to continue with. */
  | { type: 'new-venue'; name: string; draft: DealDraft | null }
  /** An admin editing the place; back to its page afterwards. */
  | { type: 'edit-venue'; venue: Venue }
  /** Deals read from screenshots by an AI chat. */
  | { type: 'import' }

export function GoingOutPage() {
  const venues = useVenues()
  const deals = useDeals()
  const favorites = useFavorites().ids
  const location = useLocation()
  const now = useNow()
  const isAdmin = useIsAdmin().data === true
  const addDeal = useAddDeal()
  const addVenue = useAddVenue()
  const adminUpdateDeal = useAdminUpdateDeal()
  const adminUpdateVenue = useAdminUpdateVenue()
  const adminDeleteDeal = useAdminDeleteDeal()
  const hideVenue = useAdminHideVenue()
  const star = useToggleFavorite()
  const { toast } = useToast()
  const undoToast = useUndoToast()
  /** Deals an admin deleted, for the few seconds "בטל" still can bring them back. */
  const removedDeals = useUndoableRemove<string>()
  const [filters, setFilters] = useState<Filters>(NO_FILTERS)
  const [shown, setShown] = useState(PAGE)
  const [panel, setPanel] = useState<Panel | null>(null)
  /** null: the search bar is closed. */
  const [query, setQuery] = useState<string | null>(null)
  const notify = useCallback((message: string) => toast(message, { tone: 'positive' }), [toast])
  const failed = useCallback(
    (err: Error) => toast(`השמירה נכשלה: ${err.message}`, { tone: 'negative' }),
    [toast],
  )

  const venueList = useMemo(() => venues.data ?? [], [venues.data])
  const hiddenDeals = removedDeals.hidden
  const dealList = useMemo(
    () => (deals.data ?? []).filter((d) => !hiddenDeals.has(d.id)),
    [deals.data, hiddenDeals],
  )
  const sections = useMemo(
    () => buildSections(venueList, dealList, location.origin, now, filters, favorites),
    [venueList, dealList, location.origin, now, filters, favorites],
  )
  // Every place, whatever the filters: a sheet may open for one they hide.
  const items = useMemo(
    () =>
      new Map(
        buildSections(venueList, dealList, location.origin, now, NO_FILTERS, favorites).all.map(
          (i) => [i.venue.id, i],
        ),
      ),
    [venueList, dealList, location.origin, now, favorites],
  )
  const searching = (query ?? '').trim() !== ''
  const results = useMemo(
    () => (searching ? searchItems(sections.all, query!) : []),
    [searching, sections.all, query],
  )

  // Stable callbacks: a Sheet re-focuses its first field when onClose changes.
  const close = useCallback(() => setPanel(null), [])
  const closeDeal = useCallback(
    () =>
      setPanel((p) =>
        p?.type === 'deal' && p.back != null ? { type: 'venue', id: p.back } : null,
      ),
    [],
  )
  const closeNewVenue = useCallback(
    () =>
      setPanel((p) =>
        p?.type === 'new-venue' && p.draft ? { type: 'deal', draft: p.draft } : null,
      ),
    [],
  )
  const closeEditVenue = useCallback(
    () => setPanel((p) => (p?.type === 'edit-venue' ? { type: 'venue', id: p.venue.id } : null)),
    [],
  )
  const newDeal = (venueId: number | null = null) =>
    setPanel({ type: 'deal', draft: emptyDraft(venueId), back: venueId ?? undefined })
  const newVenue = (name = '') => setPanel({ type: 'new-venue', name, draft: null })
  const card = (item: VenueItem) => (
    <VenueCard
      key={item.venue.id}
      item={item}
      now={now}
      onOpen={() => setPanel({ type: 'venue', id: item.venue.id })}
    />
  )

  const submitDeal = (fields: DealFields) => {
    if (panel?.type !== 'deal') return
    const back = () => setPanel(panel.back != null ? { type: 'venue', id: panel.back } : null)
    // An admin's edit: the form waits, and shows a failure itself.
    if (panel.deal) {
      return adminUpdateDeal.mutateAsync({ id: panel.deal.id, fields }).then(() => {
        notify('השינויים נשמרו')
        back()
      })
    }
    addDeal.mutate({ ...fields, id: crypto.randomUUID() }, { onError: failed })
    notify(SAVED)
    back()
  }
  /** On to a deal at this place; back to its page afterwards. */
  const continueWith = (venue: Venue, draft: DealDraft | null) =>
    setPanel({
      type: 'deal',
      draft: { ...(draft ?? emptyDraft()), venueId: venue.id },
      back: venue.id,
    })

  /** Unstarring offers "בטל"; starring shows in the button itself. */
  const toggleFavorite = (item: VenueItem) => {
    const venueId = item.venue.id
    const favorite = !item.favorite
    star.mutate(
      { venueId, favorite },
      { onError: (err) => toast(err.message, { tone: 'negative' }) },
    )
    if (!favorite) undoToast('הוסר מהמועדפים', () => star.mutate({ venueId, favorite: true }))
  }
  const hide = (venue: Venue) => {
    setPanel(null)
    hideVenue.mutate(
      { id: venue.id, hidden: true },
      {
        onSuccess: () =>
          undoToast('המקום הוסתר מהרשימה של כולם', () =>
            hideVenue.mutate({ id: venue.id, hidden: false }, { onError: failed }),
          ),
        onError: failed,
      },
    )
  }
  const deleteDeal = (deal: VenueDeal) =>
    removedDeals.remove(deal.id, 'הדיל נמחק לכולם', () => adminDeleteDeal.mutateAsync(deal.id))

  if (venues.isPending || deals.isPending) return <Loading />

  const open = panel?.type === 'venue' ? items.get(panel.id) : undefined
  const addVenueAction = (
    <SectionAction icon={Plus} onClick={() => newVenue()}>
      הוספת מקום
    </SectionAction>
  )

  return (
    <div className="space-y-2 pb-24">
      <LocationBar location={location} />
      {venues.error && <ErrorBox error={venues.error} />}
      {deals.error && <ErrorBox error={deals.error} />}

      {venueList.length === 0 ? (
        <EmptyState
          icon={MapIcon}
          title="עוד לא נטענו מקומות"
          action={
            <Button variant="secondary" onClick={() => newVenue()}>
              <Plus size={18} />
              הוספת מקום
            </Button>
          }
        >
          הם נטענים פעם בשבוע מ־OpenStreetMap.
        </EmptyState>
      ) : (
        <>
          {query != null && (
            <SearchBar value={query} onChange={setQuery} onClose={() => setQuery(null)} />
          )}
          <FilterChips
            value={filters}
            onChange={(f) => {
              setFilters(f)
              setShown(PAGE)
            }}
            onSearch={query == null ? () => setQuery('') : undefined}
          />

          {searching ? (
            <Section title="תוצאות" count={results.length}>
              {results.length === 0 ? (
                <Notice
                  icon={false}
                  action={
                    <Button variant="secondary" size="sm" onClick={() => newVenue(query!.trim())}>
                      <Plus size={16} />
                      הוספת מקום
                    </Button>
                  }
                >
                  לא נמצא מקום כזה
                  {(filters.kind !== 'all' || filters.dealsOnly || filters.memberCard) &&
                    ' בסינון הנוכחי'}
                  . מכירים אותו? אפשר להוסיף אותו.
                </Notice>
              ) : (
                results.map(card)
              )}
            </Section>
          ) : (
            <>
              {sections.favorites.length > 0 && (
                <Section title="מועדפים">{sections.favorites.map(card)}</Section>
              )}

              <Section title="עכשיו">
                {sections.now.length === 0 ? (
                  <Notice
                    icon={false}
                    action={
                      <>
                        <Button variant="secondary" size="sm" onClick={() => newDeal()}>
                          <Plus size={16} />
                          הוספת דיל
                        </Button>
                        <Button variant="secondary" size="sm" onClick={() => newVenue()}>
                          <Plus size={16} />
                          הוספת מקום
                        </Button>
                      </>
                    }
                  >
                    אין כרגע דילים פעילים בקרבת מקום. אפשר להוסיף דיל שמכירים, והוא יופיע מיד אצלכם.
                  </Notice>
                ) : (
                  sections.now.map(card)
                )}
              </Section>

              <Section title="בהמשך הערב">
                {sections.later.length === 0 ? (
                  <p className="px-1 text-sm text-ink-2">אין דילים שמתחילים בשעות הקרובות.</p>
                ) : (
                  sections.later.map(card)
                )}
              </Section>

              <Section title="כל המקומות" count={sections.all.length} action={addVenueAction}>
                {sections.all.length === 0 ? (
                  <Notice icon={false}>
                    אין מקומות שמתאימים לסינון. מכירים מקום שחסר כאן? אפשר להוסיף אותו.
                  </Notice>
                ) : (
                  sections.all.slice(0, shown).map(card)
                )}
              </Section>
              {sections.all.length > shown && (
                <Button
                  variant="secondary"
                  className="w-full"
                  onClick={() => setShown((n) => n + PAGE)}
                >
                  הצגת עוד
                </Button>
              )}
            </>
          )}

          <p className="pt-4 text-center text-xs text-ink-2">
            נתוני המקומות: ©{' '}
            <a
              href="https://www.openstreetmap.org/copyright"
              target="_blank"
              rel="noreferrer"
              className="text-accent-ink underline underline-offset-4"
            >
              תורמי OpenStreetMap
            </a>
            . חסר מקום או שהפרטים לא נכונים? אפשר להוסיף מקום, והוא יעבור לאישור.
          </p>
        </>
      )}

      <Fab onClick={() => newDeal()}>
        <Plus size={20} />
        הוספת דיל
      </Fab>

      {open && (
        <VenueSheet
          item={open}
          deals={dealList.filter((d) => d.venue_id === open.venue.id)}
          now={now}
          admin={isAdmin}
          onClose={close}
          onAddDeal={() => newDeal(open.venue.id)}
          onToggleFavorite={() => toggleFavorite(open)}
          onEditDeal={(deal) =>
            setPanel({ type: 'deal', draft: draftFromDeal(deal), deal, back: deal.venue_id })
          }
          onDeleteDeal={deleteDeal}
          onEditVenue={() => setPanel({ type: 'edit-venue', venue: open.venue })}
          onHide={() => hide(open.venue)}
        />
      )}
      {panel?.type === 'deal' && (
        <DealForm
          // A new form for each deal, so its fields start from the draft.
          key={panel.deal?.id ?? `new-${panel.draft.venueId}`}
          mode={panel.deal ? 'admin' : 'create'}
          venues={venueList}
          initial={panel.draft}
          onClose={closeDeal}
          onSubmit={submitDeal}
          onAddVenue={
            panel.deal ? undefined : (draft, name) => setPanel({ type: 'new-venue', name, draft })
          }
          onImport={panel.deal ? undefined : () => setPanel({ type: 'import' })}
        />
      )}
      {panel?.type === 'import' && (
        <ImportDealsSheet
          venues={venueList}
          admin={isAdmin}
          onClose={close}
          onDone={(count, approved) => {
            setPanel(null)
            const one = count === 1
            notify(
              approved
                ? one
                  ? 'הדיל נוסף לכולם'
                  : `נוספו ${count} דילים לכולם`
                : `${one ? 'נשלחה הצעה אחת' : `נשלחו ${count} הצעות`} לאישור. ${SAVED_LATER}`,
            )
          }}
        />
      )}
      {panel?.type === 'new-venue' && (
        <VenueForm
          mode="create"
          venues={venueList}
          location={location}
          initial={emptyVenueDraft(panel.name)}
          onClose={closeNewVenue}
          onSubmit={async (fields: VenueFields) => {
            const venue = await addVenue.mutateAsync(fields)
            notify('המקום נשמר לבית שלכם ונשלח לאישור. אחרי אישור יופיע לכולם.')
            continueWith(venue, panel.draft)
          }}
          onPick={(venue) => continueWith(venue, panel.draft)}
        />
      )}
      {panel?.type === 'edit-venue' && (
        <VenueForm
          key={panel.venue.id}
          mode="admin"
          venues={venueList}
          location={location}
          initial={venueDraftFrom(panel.venue)}
          onClose={closeEditVenue}
          onSubmit={async (fields: VenueFields) => {
            await adminUpdateVenue.mutateAsync({ id: panel.venue.id, fields })
            notify('השינויים נשמרו')
            closeEditVenue()
          }}
        />
      )}
    </div>
  )
}

/** A titled list of places; a notice or a line of text in their place stands alone. */
function Section({
  title,
  count,
  action,
  children,
}: {
  title: string
  count?: number
  action?: ReactNode
  children: ReactNode
}) {
  if (Array.isArray(children)) {
    return (
      <ListGroup title={title} count={count} action={action}>
        {children}
      </ListGroup>
    )
  }
  return (
    <section>
      <SectionHeader title={title} count={count} action={action} />
      {children}
    </section>
  )
}
