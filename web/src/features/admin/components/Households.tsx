import { House } from 'lucide-react'
import { Badge } from '@/components/ui/Badge'
import { ConfirmButton } from '@/components/ui/ConfirmButton'
import { EmptyState, ErrorBox, Loading } from '@/components/ui/Feedback'
import { ListGroup, ListRow } from '@/components/ui/ListGroup'
import { useUndoableRemove } from '@/features/going-out/hooks'
import { useHousehold } from '@/features/household/HouseholdProvider'
import type { AdminHousehold } from '@/lib/db-types'
import { useAdminHouseholds, useDeleteHousehold, useRemoveMember } from '../hooks'
import { formatDate, hasActiveMember, memberStatus } from '../lib/admin'
import { Count, Hint } from './Count'

export function Households() {
  const households = useAdminHouseholds()
  const removeMember = useRemoveMember()
  const deleteHousehold = useDeleteHousehold()
  // Keys: a household's id, or "<household>:<user>" for a member; each waits for "בטל".
  const removed = useUndoableRemove<string>()

  if (households.isPending) return <Loading />
  if (households.error) return <ErrorBox error={households.error} />
  const list = households.data.filter((h) => !removed.hidden.has(h.id))
  return (
    <div className="space-y-3">
      {list.length === 0 ? (
        <EmptyState icon={House} title="עוד אין בתים" />
      ) : (
        list.map((h) => (
          <HouseholdGroup
            key={h.id}
            household={h}
            hidden={removed.hidden}
            onRemoveMember={(userId) =>
              removed.remove(`${h.id}:${userId}`, 'החשבון הוסר מהבית', () =>
                removeMember.mutateAsync({ householdId: h.id, userId }),
              )
            }
            onDelete={() =>
              removed.remove(h.id, 'הבית נמחק', () => deleteHousehold.mutateAsync(h.id))
            }
          />
        ))
      )}
      <Hint>
        מחיקת בית מוחקת את כל הרשימות, ההוצאות, החשבונות והמטלות שלו. אפשר לבטל רק בשניות שאחרי
        המחיקה.
      </Hint>
    </div>
  )
}

function HouseholdGroup({
  household: h,
  hidden,
  onRemoveMember,
  onDelete,
}: {
  household: AdminHousehold
  hidden: ReadonlySet<string>
  onRemoveMember: (userId: string) => void
  onDelete: () => void
}) {
  const { user } = useHousehold()
  // Same rule as the server: any household the admin belongs to is theirs.
  const own = h.members.some((m) => m.user_id === user.id)
  const members = h.members.filter((m) => !hidden.has(`${h.id}:${m.user_id}`))

  return (
    <ListGroup
      headingLevel="h2"
      title={
        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
          <span className="min-w-0 break-words">{h.name}</span>
          {own && <Badge tone="accent">הבית שלך</Badge>}
          {!hasActiveMember(h.members) && <Badge tone="warning">אין חשבון פעיל</Badge>}
        </span>
      }
      footer={
        <div className="space-y-2">
          <p>
            <Count n={h.expense_count} one="הוצאה" many="הוצאות" /> ·{' '}
            <Count n={h.bill_count} one="חשבון" many="חשבונות" /> ·{' '}
            <Count n={h.chore_count} one="מטלה" many="מטלות" /> ·{' '}
            <Count n={h.list_item_count} one="פריט ברשימה" many="פריטים ברשימה" />
          </p>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs">
              נוצר: <span className="num">{formatDate(h.created_at)}</span>
            </span>
            <ConfirmButton
              size="sm"
              variant="secondary"
              confirmLabel="למחוק לצמיתות?"
              disabled={own}
              title={own ? 'הבית שלך' : undefined}
              onConfirm={onDelete}
            >
              מחיקת הבית
            </ConfirmButton>
          </div>
        </div>
      }
    >
      {members.length === 0 ? (
        <li className="px-4 py-3 text-sm text-ink-2">אין חברים בבית</li>
      ) : (
        members.map((m) => {
          const status = memberStatus(m)
          const self = m.user_id === user.id
          return (
            <ListRow
              key={m.user_id}
              title={m.display_name}
              meta={m.email ? <span className="num">{m.email}</span> : undefined}
              trailing={
                status === 'placeholder' ? (
                  <Badge>בלי חשבון</Badge>
                ) : status === 'deleted' ? (
                  <Badge tone="negative">חשבון נמחק</Badge>
                ) : self ? (
                  <Badge tone="accent">החשבון שלך</Badge>
                ) : undefined
              }
              trailingControl={
                self ? undefined : (
                  <ConfirmButton
                    size="sm"
                    variant="ghost"
                    confirmLabel="להסיר?"
                    onConfirm={() => onRemoveMember(m.user_id)}
                  >
                    הסרה
                  </ConfirmButton>
                )
              }
            />
          )
        })
      )}
    </ListGroup>
  )
}
