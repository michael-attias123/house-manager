import { useCallback, useState, type ReactNode } from 'react'
import { Martini, Navigation, Pencil } from 'lucide-react'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { ConfirmButton } from '@/components/ui/ConfirmButton'
import { EmojiIcon } from '@/components/ui/EmojiIcon'
import { EmptyState, ErrorBox, Loading } from '@/components/ui/Feedback'
import { Field, Input } from '@/components/ui/Field'
import { IconTile } from '@/components/ui/IconTile'
import { Notice } from '@/components/ui/Notice'
import { Nums } from '@/components/ui/Nums'
import { DealForm } from '@/components/going-out/DealForm'
import { VenueForm } from '@/components/going-out/VenueForm'
import {
  useAdminUpdateDeal,
  useAdminUpdateVenue,
  useLocation,
  useUndoableRemove,
} from '@/features/going-out/hooks'
import { draftFromDeal } from '@/features/going-out/lib/draft'
import { dealSchedule, formatAgo } from '@/features/going-out/lib/format'
import { dealKind, venueKind } from '@/features/going-out/lib/kinds'
import { wazeUrl } from '@/features/going-out/lib/search'
import {
  useAdminSuggestions,
  useApproveVenueAndDeal,
  useMergeVenue,
  useReviewDeal,
  useReviewVenue,
} from '../hooks'
import {
  suggestionDealFields,
  suggestionVenueDraft,
  type AdminSuggestion,
} from '../lib/suggestions'
import { Hint } from './Count'

/** A review waits a few seconds behind "בטל" (toast) before it goes out; the card leaves at once. */
type Act = (message: string, write: () => Promise<unknown>) => void

const keyOf = (s: AdminSuggestion) =>
  s.item_type === 'deal' ? `deal:${s.deal_id}` : `venue:${s.venue_id}`

export function Suggestions() {
  const suggestions = useAdminSuggestions()
  const reviewed = useUndoableRemove<string>()
  if (suggestions.isPending) return <Loading />
  if (suggestions.error) return <ErrorBox error={suggestions.error} />
  const list = suggestions.data.filter((s) => !reviewed.hidden.has(keyOf(s)))
  return (
    <div className="space-y-3">
      {list.length === 0 ? (
        <EmptyState icon={Martini} title="אין הצעות שממתינות לאישור" />
      ) : (
        list.map((s) => {
          const key = keyOf(s)
          const act: Act = (message, write) => reviewed.remove(key, message, write)
          return s.item_type === 'deal' ? (
            <DealSuggestion key={key} suggestion={s} act={act} />
          ) : (
            <VenueSuggestion key={key} suggestion={s} act={act} />
          )
        })
      )}
      <Hint>
        אישור מציג את ההצעה בלאן יוצאים לכל הבתים. הצעה שנדחתה נשארת רק אצל הבית שהציע, ב„ההצעות
        שלי”, עם ההערה; עריכה שלהם שולחת אותה שוב לאישור. עריכה כאן משנה את הפרטים ומשאירה את ההצעה
        ממתינה. מיזוג מעביר את הדילים של מקום כפול אל המקום הקיים ומוחק את ההצעה.
      </Hint>
    </div>
  )
}

/** "מבית {household} · לפני 2 שעות". */
function Origin({ suggestion: s }: { suggestion: AdminSuggestion }) {
  return (
    <p className="text-xs text-ink-2">
      מבית {s.household_name ?? '—'} · <Nums text={formatAgo(s.created_at)} />
    </p>
  )
}

function Duplicate({ name }: { name: string }) {
  return (
    <Notice tone="warning" title="כפילות?">
      נראה כמו „{name}”, שכבר מופיע לכולם.
    </Notice>
  )
}

/** The admin's edit of a row: the shared going-out forms, in admin mode. The row stays pending. */
function useEditing() {
  const [editing, setEditing] = useState(false)
  // Stable: a Sheet re-focuses its first field when onClose changes.
  const close = useCallback(() => setEditing(false), [])
  return { editing, open: () => setEditing(true), close }
}

function EditDeal({
  suggestion: s,
  onClose,
}: {
  suggestion: AdminSuggestion
  onClose: () => void
}) {
  const update = useAdminUpdateDeal()
  return (
    <DealForm
      mode="admin"
      venues={[]}
      place={{ name: s.venue_name, kind: s.venue_kind }}
      initial={draftFromDeal(suggestionDealFields(s))}
      onClose={onClose}
      onSubmit={(fields) => update.mutateAsync({ id: s.deal_id!, fields }).then(onClose)}
    />
  )
}

function EditVenue({
  suggestion: s,
  onClose,
}: {
  suggestion: AdminSuggestion
  onClose: () => void
}) {
  const update = useAdminUpdateVenue()
  const location = useLocation()
  return (
    <VenueForm
      mode="admin"
      venues={[]}
      location={location}
      initial={suggestionVenueDraft(s)}
      onClose={onClose}
      onSubmit={(fields) => update.mutateAsync({ id: s.venue_id, fields }).then(onClose)}
    />
  )
}

function EditButton({ onClick }: { onClick: () => void }) {
  return (
    <Button size="sm" variant="ghost" onClick={onClick}>
      <Pencil size={14} />
      עריכה
    </Button>
  )
}

function DealSuggestion({ suggestion: s, act }: { suggestion: AdminSuggestion; act: Act }) {
  const review = useReviewDeal()
  const approveBoth = useApproveVenueAndDeal()
  const edit = useEditing()
  const dealId = s.deal_id!
  const venuePending = s.venue_status !== 'approved'

  return (
    <Card className="space-y-3">
      <div className="flex items-start gap-3">
        <IconTile label={s.deal_kind ? dealKind(s.deal_kind).label : undefined}>
          <EmojiIcon emoji={dealKind(s.deal_kind ?? 'happy_hour').emoji} />
        </IconTile>
        <div className="min-w-0 flex-1 space-y-1">
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-ink-2">
            <EmojiIcon emoji={venueKind(s.venue_kind).emoji} size={16} className="text-ink-3" />
            <span className="min-w-0 font-medium break-words text-ink">{s.venue_name}</span>
            {venuePending && <Badge tone="warning">מקום חדש</Badge>}
          </p>
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="min-w-0 font-semibold break-words">{s.title}</h3>
            {s.deal_kind && <Badge>{dealKind(s.deal_kind).label}</Badge>}
          </div>
          <p className="text-sm text-ink-2">
            <Nums text={dealSchedule({ ...s, kind: s.deal_kind ?? 'happy_hour' })} />
          </p>
          {s.note && <p className="text-sm text-ink-2">{s.note}</p>}
          <Origin suggestion={s} />
        </div>
      </div>

      {venuePending && s.similar_venue_name && <Duplicate name={s.similar_venue_name} />}

      <ReviewActions
        approveLabel={venuePending ? 'אישור המקום והדיל' : 'אישור'}
        notePlaceholder="למשל: הדיל כבר לא בתוקף"
        onApprove={() =>
          act(
            'ההצעה אושרה',
            venuePending
              ? () => approveBoth.mutateAsync({ venueId: s.venue_id, dealId })
              : () => review.mutateAsync({ id: dealId, approve: true }),
          )
        }
        onReject={(note) =>
          act('ההצעה נדחתה', () => review.mutateAsync({ id: dealId, approve: false, note }))
        }
      >
        <EditButton onClick={edit.open} />
      </ReviewActions>
      {edit.editing && <EditDeal suggestion={s} onClose={edit.close} />}
    </Card>
  )
}

function VenueSuggestion({ suggestion: s, act }: { suggestion: AdminSuggestion; act: Act }) {
  const review = useReviewVenue()
  const merge = useMergeVenue()
  const edit = useEditing()
  const located = s.venue_lat != null && s.venue_lng != null

  return (
    <Card className="space-y-3">
      <div className="flex items-start gap-3">
        <IconTile label={venueKind(s.venue_kind).label}>
          <EmojiIcon emoji={venueKind(s.venue_kind).emoji} />
        </IconTile>
        <div className="min-w-0 flex-1 space-y-1">
          <div className="flex flex-wrap items-center gap-2">
            <h3 className="min-w-0 font-semibold break-words">{s.venue_name}</h3>
            <Badge>{venueKind(s.venue_kind).label}</Badge>
            <Badge tone="warning">מקום חדש</Badge>
          </div>
          {s.venue_address && (
            <p className="text-sm text-ink-2">
              <Nums text={s.venue_address} />
            </p>
          )}
          {!located && <p className="text-sm text-ink-2">נוסף בלי מיקום</p>}
          <Origin suggestion={s} />
        </div>
      </div>

      {located && (
        <a
          href={wazeUrl({ lat: s.venue_lat!, lng: s.venue_lng! })}
          target="_blank"
          rel="noreferrer"
          className="-ms-1 inline-flex min-h-11 items-center gap-1.5 rounded-control px-1 text-sm font-medium text-accent-ink underline-offset-4 outline-none hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
        >
          <Navigation size={16} aria-hidden />
          בדיקת המיקום ב-Waze
        </a>
      )}

      {s.similar_venue_name && <Duplicate name={s.similar_venue_name} />}

      <ReviewActions
        approveLabel="אישור"
        notePlaceholder="למשל: המקום נסגר"
        onApprove={() =>
          act('המקום אושר', () => review.mutateAsync({ id: s.venue_id, approve: true }))
        }
        onReject={(note) =>
          act('המקום נדחה', () => review.mutateAsync({ id: s.venue_id, approve: false, note }))
        }
      >
        {s.similar_venue_id != null && (
          <ConfirmButton
            size="sm"
            variant="secondary"
            confirmLabel="למזג?"
            onConfirm={() =>
              act('המקומות מוזגו', () =>
                merge.mutateAsync({ from: s.venue_id, into: s.similar_venue_id! }),
              )
            }
          >
            מיזוג אל {s.similar_venue_name}
          </ConfirmButton>
        )}
        <EditButton onClick={edit.open} />
      </ReviewActions>
      {edit.editing && <EditVenue suggestion={s} onClose={edit.close} />}
    </Card>
  )
}

interface ReviewActionsProps {
  approveLabel: string
  notePlaceholder: string
  onApprove: () => void
  onReject: (note: string) => void
  /** More buttons after "דחייה" (the venue's merge, "עריכה"). */
  children?: ReactNode
}

/** "אישור" | "דחייה"; rejecting first asks for an optional note to the household. */
function ReviewActions({
  approveLabel,
  notePlaceholder,
  onApprove,
  onReject,
  children,
}: ReviewActionsProps) {
  const [rejecting, setRejecting] = useState(false)
  const [note, setNote] = useState('')

  if (rejecting) {
    return (
      <div className="space-y-2">
        <Field label="הערה לבית שהציע (לא חובה)">
          {(id) => (
            <Input
              id={id}
              value={note}
              maxLength={200}
              placeholder={notePlaceholder}
              onChange={(e) => setNote(e.target.value)}
            />
          )}
        </Field>
        <div className="flex flex-wrap gap-2">
          <ConfirmButton
            size="sm"
            variant="secondary"
            confirmLabel="לדחות?"
            onConfirm={() => onReject(note)}
          >
            דחייה
          </ConfirmButton>
          <Button
            size="sm"
            variant="ghost"
            onClick={() => {
              setRejecting(false)
              setNote('')
            }}
          >
            ביטול
          </Button>
        </div>
      </div>
    )
  }

  return (
    <div className="flex flex-wrap gap-2">
      <Button size="sm" onClick={onApprove}>
        {approveLabel}
      </Button>
      <Button size="sm" variant="secondary" onClick={() => setRejecting(true)}>
        דחייה
      </Button>
      {children}
    </div>
  )
}
