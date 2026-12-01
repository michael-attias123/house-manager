import { useEffect, useRef, useState } from 'react'
import { CircleAlert } from 'lucide-react'
import type { Chore } from '@/lib/db-types'
import { relativeDay, todayISO } from '@/lib/dates'
import { Badge } from '@/components/ui/Badge'
import { Checkbox } from '@/components/ui/Checkbox'
import { EmojiIcon } from '@/components/ui/EmojiIcon'
import { IconTile } from '@/components/ui/IconTile'
import { ListRow } from '@/components/ui/ListGroup'
import { MemberAvatar } from '@/components/ui/MemberAvatar'
import { useHousehold } from '@/features/household/HouseholdProvider'
import { bucketTone, choreBucket, recurrenceLabel } from '../lib/chores'

interface ChoreRowProps {
  chore: Chore
  onComplete: () => void
  /** Opens the chore for editing; without it the row is not a button. */
  onOpen?: () => void
}

/** How long the check stays filled before the row moves on. */
const CHECK_HOLD_MS = 280

/** Digits in Hebrew text, LTR-isolated ("בעוד 3 ימים"). */
function withNums(text: string) {
  return text.split(/(\d+)/).map((part, i) =>
    /^\d+$/.test(part) ? (
      <span key={i} className="num">
        {part}
      </span>
    ) : (
      part
    ),
  )
}

/** A chore as a list row: the done checkbox, its icon, how often, who and when. */
export function ChoreRow({ chore, onComplete, onOpen }: ChoreRowProps) {
  const { memberById } = useHousehold()
  const bucket = choreBucket(chore, todayISO())
  const assignee = chore.assignment !== 'anyone' ? memberById(chore.assignee_id) : undefined

  // The check fills for a moment before the row moves on. Checked "for" a due day, so a
  // recurring chore that stays in view (its next day) shows unchecked again.
  const [checkedFor, setCheckedFor] = useState<string | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const completeRef = useRef(onComplete)
  useEffect(() => {
    completeRef.current = onComplete
  })
  // Leaving the page while the check is held still records it.
  useEffect(
    () => () => {
      if (timer.current) {
        clearTimeout(timer.current)
        completeRef.current()
      }
    },
    [],
  )

  function check() {
    if (timer.current) return
    setCheckedFor(chore.next_due)
    timer.current = setTimeout(() => {
      timer.current = null
      completeRef.current()
    }, CHECK_HOLD_MS)
  }

  const meta = [recurrenceLabel(chore), chore.assignment === 'rotate' ? 'בתורנות' : null]
    .filter(Boolean)
    .join(' · ')

  const content = {
    leadingControl: (
      <Checkbox
        aria-label={`סימון ${chore.title} כבוצע`}
        checked={checkedFor === chore.next_due}
        onChange={check}
        className="size-11 justify-center"
      />
    ),
    leading: (
      <IconTile>
        <EmojiIcon emoji={chore.emoji ?? '✅'} />
      </IconTile>
    ),
    title: chore.title,
    meta: withNums(meta),
    trailing: (
      <>
        <Badge tone={bucketTone(bucket)} icon={bucket === 'overdue' ? CircleAlert : undefined}>
          {withNums(relativeDay(chore.next_due))}
        </Badge>
        {assignee && (
          <>
            <span className="sr-only">{`באחריות ${assignee.display_name}`}</span>
            <span aria-hidden className="flex">
              <MemberAvatar member={assignee} size="sm" />
            </span>
          </>
        )}
      </>
    ),
  }

  return onOpen ? <ListRow {...content} onClick={onOpen} /> : <ListRow {...content} />
}
