import { UserRound } from 'lucide-react'
import { Badge } from '@/components/ui/Badge'
import { ConfirmButton } from '@/components/ui/ConfirmButton'
import { EmptyState, ErrorBox, Loading } from '@/components/ui/Feedback'
import { ListGroup, ListRow } from '@/components/ui/ListGroup'
import { useUndoableRemove } from '@/features/going-out/hooks'
import { useHousehold } from '@/features/household/HouseholdProvider'
import { useAdminUsers, useAllowedEmails, useDeleteUser } from '../hooks'
import { formatDate, formatDateTime } from '../lib/admin'
import { Hint } from './Count'

export function Users() {
  const { user } = useHousehold()
  const users = useAdminUsers()
  const emails = useAllowedEmails()
  const remove = useDeleteUser()
  const removed = useUndoableRemove<string>()

  if (users.isPending) return <Loading />
  if (users.error) return <ErrorBox error={users.error} />
  // An empty list lets everyone in, so "not on the list" only matters once it has addresses.
  const listActive = (emails.data?.length ?? 0) > 0
  const list = users.data.filter((u) => !removed.hidden.has(u.id))

  return (
    <div className="space-y-3">
      {list.length === 0 ? (
        <EmptyState icon={UserRound} title="עוד אין משתמשים" />
      ) : (
        <ListGroup aria-label="משתמשים">
          {list.map((u) => {
            const self = u.id === user.id
            const badges = [
              u.is_admin && (
                <Badge key="admin" tone="accent">
                  הרשאת ניהול
                </Badge>
              ),
              self && (
                <Badge key="self" tone="accent">
                  החשבון שלך
                </Badge>
              ),
              listActive && !u.on_allowlist && (
                <Badge key="list" tone="warning">
                  לא ברשימת ההרשמה
                </Badge>
              ),
            ].filter(Boolean)
            return (
              <ListRow
                key={u.id}
                title={<span className="font-medium">{u.full_name || u.email || '—'}</span>}
                meta={u.full_name && u.email ? <span className="num">{u.email}</span> : undefined}
              >
                <div className="space-y-1.5 px-4 pb-3 text-xs text-ink-2">
                  {badges.length > 0 && <div className="flex flex-wrap gap-1.5">{badges}</div>}
                  <p>
                    הצטרפות: <span className="num">{formatDate(u.created_at)}</span>
                    {' · '}
                    כניסה אחרונה: <span className="num">{formatDateTime(u.last_sign_in_at)}</span>
                  </p>
                  {u.household_names.length > 0 && (
                    <p className="break-words">{u.household_names.join(' · ')}</p>
                  )}
                  {!self && !u.is_admin && (
                    <ConfirmButton
                      size="sm"
                      variant="ghost"
                      className="-ms-3"
                      confirmLabel="למחוק את החשבון?"
                      onConfirm={() =>
                        removed.remove(u.id, 'החשבון נמחק', () => remove.mutateAsync(u.id))
                      }
                    >
                      מחיקת החשבון
                    </ConfirmButton>
                  )}
                </div>
              </ListRow>
            )
          })}
        </ListGroup>
      )}
      <Hint>
        מחיקה מוציאה את החשבון מכל הבתים. הוצאות ויתרות שנרשמו עליו נשארות על שם בלי חשבון. אחרי
        מחיקה יש כמה שניות לבטל.
      </Hint>
    </div>
  )
}
