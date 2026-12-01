import { useId, useState } from 'react'
import { Trash2 } from 'lucide-react'
import type { Chore, ChoreRecurrence } from '@/lib/db-types'
import { todayISO, WEEKDAY_LABELS } from '@/lib/dates'
import { Button } from '@/components/ui/Button'
import { Chip } from '@/components/ui/Chip'
import { Field, Input, Select } from '@/components/ui/Field'
import { EmojiIcon } from '@/components/ui/EmojiIcon'
import { ErrorBox } from '@/components/ui/Feedback'
import { IconPicker } from '@/components/ui/IconPicker'
import { Segmented } from '@/components/ui/Segmented'
import { Sheet } from '@/components/ui/Sheet'
import { useHousehold } from '@/features/household/HouseholdProvider'
import { ICON_CHOICES } from '@/lib/icons'
import { useArchiveChoreWithUndo, useSaveChore } from '../hooks'
import { CHORE_PRESETS, type ChorePreset } from '../lib/chores'

const RECURRENCES: { value: ChoreRecurrence; label: string }[] = [
  { value: 'daily', label: 'כל יום' },
  { value: 'weekly', label: 'בימים קבועים בשבוע' },
  { value: 'every_n_days', label: 'כל כמה ימים' },
  { value: 'monthly', label: 'כל חודש' },
  { value: 'once', label: 'פעם אחת' },
]

export function ChoreSheet({ chore, onClose }: { chore?: Chore; onClose: () => void }) {
  const { household, members, user } = useHousehold()
  const save = useSaveChore()
  const archive = useArchiveChoreWithUndo()
  const iconLabelId = useId()
  const assignmentLabelId = useId()
  const [title, setTitle] = useState(chore?.title ?? '')
  const [emoji, setEmoji] = useState(chore?.emoji ?? '✅')
  const [recurrence, setRecurrence] = useState<ChoreRecurrence>(chore?.recurrence ?? 'weekly')
  const [weekdays, setWeekdays] = useState<number[]>(chore?.weekdays ?? [new Date().getDay()])
  const [intervalDays, setIntervalDays] = useState(String(chore?.interval_days ?? 3))
  const [assignment, setAssignment] = useState<Chore['assignment']>(chore?.assignment ?? 'rotate')
  const [assignee, setAssignee] = useState(chore?.assignee_id ?? user.id)
  const [nextDue, setNextDue] = useState(chore?.next_due ?? todayISO())
  const [error, setError] = useState<unknown>(null)

  function applyPreset(p: ChorePreset) {
    setTitle(p.title)
    setEmoji(p.emoji)
    setRecurrence(p.recurrence)
    if (p.weekdays) setWeekdays(p.weekdays)
    if (p.interval_days) setIntervalDays(String(p.interval_days))
  }

  async function submit() {
    setError(null)
    if (!title.trim()) return setError(new Error('צריך שם למטלה'))
    if (recurrence === 'weekly' && weekdays.length === 0) return setError(new Error('בחרו לפחות יום אחד'))
    try {
      await save.mutateAsync({
        id: chore?.id,
        household_id: household.id,
        title: title.trim(),
        emoji: emoji || null,
        recurrence,
        weekdays: recurrence === 'weekly' ? [...weekdays].sort() : null,
        interval_days: recurrence === 'every_n_days' ? Math.max(1, Number(intervalDays) || 1) : null,
        assignment,
        assignee_id: assignment === 'anyone' ? null : assignee,
        next_due: nextDue,
      })
      onClose()
    } catch (err) {
      setError(err)
    }
  }

  return (
    <Sheet
      open
      onClose={onClose}
      title={chore ? 'עריכת מטלה' : 'מטלה חדשה'}
      footer={
        <div className="flex gap-2">
          <Button className="flex-1" onClick={submit} loading={save.isPending}>
            שמירה
          </Button>
          {chore && (
            <Button
              variant="ghost"
              onClick={() => {
                // The undo toast takes over from here; a failure shows its own toast.
                archive(chore).catch(() => undefined)
                onClose()
              }}
            >
              <Trash2 size={18} aria-hidden />
              מחיקה
            </Button>
          )}
        </div>
      }
    >
      <div className="space-y-4">
        {!chore && (
          <div className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-1">
            {CHORE_PRESETS.map((p) => (
              <Chip key={p.title} selected={title === p.title} onClick={() => applyPreset(p)}>
                <EmojiIcon emoji={p.emoji} size={16} />
                {p.title}
              </Chip>
            ))}
          </div>
        )}
        <Field label="מה צריך לעשות?">
          {(id) => <Input id={id} value={title} onChange={(e) => setTitle(e.target.value)} />}
        </Field>
        <div className="space-y-1.5">
          <span id={iconLabelId} className="block text-sm font-medium text-ink-2">
            אייקון
          </span>
          <IconPicker
            choices={ICON_CHOICES.chores}
            value={emoji}
            onChange={setEmoji}
            aria-labelledby={iconLabelId}
          />
        </div>
        <Field label="כל כמה זמן?">
          {(id) => (
            <Select id={id} value={recurrence} onChange={(e) => setRecurrence(e.target.value as ChoreRecurrence)}>
              {RECURRENCES.map((r) => (
                <option key={r.value} value={r.value}>
                  {r.label}
                </option>
              ))}
            </Select>
          )}
        </Field>
        {recurrence === 'weekly' && (
          <div role="group" aria-label="ימים בשבוע" className="flex justify-between gap-1">
            {WEEKDAY_LABELS.map((label, day) => (
              <Chip
                key={day}
                selected={weekdays.includes(day)}
                className="h-10 w-10 justify-center px-0"
                onClick={() =>
                  setWeekdays((w) => (w.includes(day) ? w.filter((d) => d !== day) : [...w, day]))
                }
              >
                {label}
              </Chip>
            ))}
          </div>
        )}
        {recurrence === 'every_n_days' && (
          <Field label="מספר ימים">
            {(id) => (
              <Input id={id} inputMode="numeric" value={intervalDays} onChange={(e) => setIntervalDays(e.target.value)} />
            )}
          </Field>
        )}
        <div className="space-y-1.5">
          <span id={assignmentLabelId} className="block text-sm font-medium text-ink-2">
            באחריות מי?
          </span>
          <Segmented
            role="radiogroup"
            aria-labelledby={assignmentLabelId}
            value={assignment}
            onChange={setAssignment}
            options={[
              { value: 'rotate', label: 'תורנות' },
              { value: 'fixed', label: 'קבוע' },
              { value: 'anyone', label: 'מי שפנוי' },
            ]}
          />
        </div>
        {assignment !== 'anyone' && (
          <Field label={assignment === 'rotate' ? 'התור הבא' : 'באחריות'}>
            {(id) => (
              <Select id={id} value={assignee} onChange={(e) => setAssignee(e.target.value)}>
                {members.map((m) => (
                  <option key={m.user_id} value={m.user_id}>
                    {m.display_name}
                  </option>
                ))}
              </Select>
            )}
          </Field>
        )}
        <Field label="מתי בפעם הבאה?">
          {(id) => <Input id={id} type="date" value={nextDue} onChange={(e) => setNextDue(e.target.value)} />}
        </Field>
        {error != null && <ErrorBox error={error} />}
      </div>
    </Sheet>
  )
}
