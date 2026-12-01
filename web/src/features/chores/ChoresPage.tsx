import { useMemo, useState } from 'react'
import { Plus, Sparkles } from 'lucide-react'
import type { Chore } from '@/lib/db-types'
import { monthKey, todayISO } from '@/lib/dates'
import { iconFor } from '@/lib/icons'
import { Button } from '@/components/ui/Button'
import { Chip } from '@/components/ui/Chip'
import { EmptyState, ErrorBox, Loading } from '@/components/ui/Feedback'
import { Fab } from '@/components/ui/Fab'
import { ListGroup, ListRow } from '@/components/ui/ListGroup'
import { MemberAvatar } from '@/components/ui/MemberAvatar'
import { Segmented } from '@/components/ui/Segmented'
import { useHousehold } from '@/features/household/HouseholdProvider'
import { ChoreRow } from './components/ChoreRow'
import { ChoreSheet } from './components/ChoreSheet'
import { useChoreCompletions, useChores, useCompleteChoreWithUndo } from './hooks'
import { BUCKET_TITLES, completionCounts, groupByBucket, isDueBy, weekEnd } from './lib/chores'

type View = 'today' | 'week' | 'all'

const VIEW_EMPTY: Record<View, string> = {
  today: 'אין מטלות פתוחות להיום.',
  week: 'אין מטלות פתוחות השבוע.',
  all: 'אין מטלות פתוחות.',
}

export function ChoresPage() {
  const { members, user } = useHousehold()
  const chores = useChores()
  const completions = useChoreCompletions()
  const complete = useCompleteChoreWithUndo()
  const [view, setView] = useState<View>('today')
  const [mineOnly, setMineOnly] = useState(false)
  const [editing, setEditing] = useState<Chore | 'new' | null>(null)

  const today = todayISO()
  const visible = useMemo(() => {
    let list = chores.data ?? []
    if (view === 'today') list = list.filter((c) => isDueBy(c, today))
    if (view === 'week') list = list.filter((c) => isDueBy(c, weekEnd(today)))
    if (mineOnly) list = list.filter((c) => c.assignment === 'anyone' || c.assignee_id === user.id)
    return list
  }, [chores.data, view, mineOnly, today, user.id])

  const counts = completionCounts(completions.data ?? [], monthKey(today))

  if (chores.isPending) return <Loading />

  const hasChores = (chores.data?.length ?? 0) > 0

  return (
    <div className="space-y-3 pb-24">
      <div className="flex items-center gap-3">
        <Segmented
          role="radiogroup"
          aria-label="תקופה"
          className="flex-1"
          value={view}
          onChange={setView}
          options={[
            { value: 'today', label: 'היום' },
            { value: 'week', label: 'השבוע' },
            { value: 'all', label: 'הכל' },
          ]}
        />
        <Chip selected={mineOnly} onClick={() => setMineOnly((v) => !v)}>
          רק שלי
        </Chip>
      </div>
      {chores.error && <ErrorBox error={chores.error} />}

      {visible.length === 0 ? (
        hasChores ? (
          <EmptyState icon={Sparkles} title="הכל בוצע">
            {VIEW_EMPTY[view]}
          </EmptyState>
        ) : (
          <EmptyState
            icon={iconFor('🧹') ?? Sparkles}
            title="עוד אין מטלות"
            action={
              <Button onClick={() => setEditing('new')}>
                <Plus size={18} aria-hidden />
                הוספת מטלה
              </Button>
            }
          >
            מוסיפים מטלות חוזרות, ובוחרים תורנות או אחריות קבועה.
          </EmptyState>
        )
      ) : (
        groupByBucket(visible, today).map(({ bucket, chores: group }) => (
          <ListGroup key={bucket} title={BUCKET_TITLES[bucket]} count={group.length}>
            {group.map((chore) => (
              <ChoreRow
                key={chore.id}
                chore={chore}
                onComplete={() => complete(chore)}
                onOpen={() => setEditing(chore)}
              />
            ))}
          </ListGroup>
        ))
      )}

      {members.length > 1 && (
        <ListGroup title="בוצעו החודש">
          {members.map((m) => (
            <ListRow
              key={m.user_id}
              leading={
                <span aria-hidden className="flex">
                  <MemberAvatar member={m} />
                </span>
              }
              title={m.display_name}
              trailing={
                <span className="text-sm text-ink-2">
                  <span className="num font-semibold text-ink">{counts[m.user_id] ?? 0}</span>{' '}
                  {(counts[m.user_id] ?? 0) === 1 ? 'מטלה' : 'מטלות'}
                </span>
              }
            />
          ))}
        </ListGroup>
      )}

      <Fab onClick={() => setEditing('new')}>
        <Plus size={20} aria-hidden />
        מטלה
      </Fab>
      {editing && (
        <ChoreSheet chore={editing === 'new' ? undefined : editing} onClose={() => setEditing(null)} />
      )}
    </div>
  )
}
