import { useState } from 'react'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { ErrorBox, Loading } from '@/components/ui/Feedback'
import { Field, Input } from '@/components/ui/Field'
import { ListGroup, ListRow } from '@/components/ui/ListGroup'
import { Notice } from '@/components/ui/Notice'
import { useToast } from '@/components/ui/Toast'
import { useUndoToast } from '@/features/going-out/hooks'
import { useHousehold } from '@/features/household/HouseholdProvider'
import type { AllowedEmail } from '@/lib/db-types'
import { useAddAllowedEmail, useAllowedEmails, useRemoveAllowedEmail } from '../hooks'
import { isValidEmail, normalizeEmail } from '../lib/admin'
import { Hint } from './Count'

export function AllowedEmails() {
  const { user } = useHousehold()
  const emails = useAllowedEmails()
  const add = useAddAllowedEmail()
  const remove = useRemoveAllowedEmail()
  const { toast } = useToast()
  const undoToast = useUndoToast()
  const [email, setEmail] = useState('')
  const [note, setNote] = useState('')
  const [invalid, setInvalid] = useState(false)
  const mine = normalizeEmail(user.email ?? '')

  if (emails.isPending) return <Loading />
  if (emails.error) return <ErrorBox error={emails.error} />
  const list = emails.data

  function submit() {
    if (!isValidEmail(email)) {
      setInvalid(true)
      return
    }
    setInvalid(false)
    add.mutate(
      { email, note },
      {
        onSuccess: () => {
          setEmail('')
          setNote('')
        },
      },
    )
  }

  /** "בטל" adds the address back, with its note. */
  function removeRow(row: AllowedEmail) {
    remove.mutate(row.email, {
      onSuccess: () =>
        undoToast('הכתובת הוסרה מהרשימה', () =>
          add.mutate(
            { email: row.email, note: row.note ?? '' },
            { onError: (err) => toast(err.message, { tone: 'negative' }) },
          ),
        ),
    })
  }

  return (
    <div className="space-y-3">
      {list.length === 0 && (
        <Notice tone="warning">
          הרשימה ריקה, ולכן כל חשבון Google יכול להירשם. הוספת כתובת ראשונה סוגרת את ההרשמה לכל
          השאר, והכתובת שלך נוספת אוטומטית.
        </Notice>
      )}

      <Card>
        <form
          noValidate
          className="space-y-3"
          onSubmit={(e) => {
            e.preventDefault()
            submit()
          }}
        >
          <Field label="כתובת Gmail">
            {(id) => (
              <Input
                id={id}
                type="email"
                dir="ltr"
                inputMode="email"
                autoComplete="off"
                placeholder="you@gmail.com"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value)
                  setInvalid(false)
                }}
              />
            )}
          </Field>
          <Field label="הערה (לא חובה)">
            {(id) => <Input id={id} value={note} onChange={(e) => setNote(e.target.value)} />}
          </Field>
          <Button type="submit" className="w-full" disabled={!email.trim()} loading={add.isPending}>
            הוספה
          </Button>
          {invalid && <ErrorBox error="הכתובת לא נראית תקינה." />}
          {add.error && <ErrorBox error={add.error} />}
        </form>
      </Card>

      {list.length > 0 && (
        <ListGroup title="מורשים להירשם" count={list.length}>
          {list.map((row) => {
            const own = row.email === mine
            return (
              <ListRow
                key={row.email}
                title={<span className="num">{row.email}</span>}
                meta={row.note || undefined}
                trailing={own ? <Badge tone="accent">הכתובת שלך</Badge> : undefined}
                trailingControl={
                  own ? undefined : (
                    <Button
                      size="sm"
                      variant="ghost"
                      disabled={remove.isPending}
                      onClick={() => removeRow(row)}
                    >
                      הסרה
                    </Button>
                  )
                }
              />
            )
          })}
        </ListGroup>
      )}
      {remove.error && <ErrorBox error={remove.error} />}

      <Hint>הסרה חוסמת רק הרשמה חדשה. חשבון קיים ממשיך לעבוד עד שמוחקים אותו בלשונית משתמשים.</Hint>
    </div>
  )
}
