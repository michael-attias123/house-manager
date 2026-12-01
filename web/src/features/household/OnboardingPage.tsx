import { useState, type FormEvent } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import type { User } from '@supabase/supabase-js'
import { supabase } from '@/lib/supabase'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { Field, Input } from '@/components/ui/Field'
import { ErrorBox } from '@/components/ui/Feedback'
import { Segmented } from '@/components/ui/Segmented'
import { createHousehold, joinHousehold } from './api'
import { householdKeys } from './HouseholdProvider'

export function OnboardingPage({ user }: { user: User }) {
  const queryClient = useQueryClient()
  const suggestedName =
    (user.user_metadata?.full_name as string | undefined)?.split(' ')[0] ??
    user.email?.split('@')[0] ??
    ''
  const [mode, setMode] = useState<'create' | 'join'>('create')
  const [displayName, setDisplayName] = useState(suggestedName)
  const [householdName, setHouseholdName] = useState('הבית שלנו')
  const [code, setCode] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<unknown>(null)

  async function submit(e: FormEvent) {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      if (mode === 'create') await createHousehold(householdName, displayName)
      else await joinHousehold(code, displayName)
      await queryClient.invalidateQueries({ queryKey: householdKeys.mine(user.id) })
    } catch (err) {
      setError(err)
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="mx-auto flex min-h-dvh max-w-sm flex-col justify-center gap-6 bg-page px-6 py-10">
      <div className="space-y-2">
        <h1 className="text-2xl font-bold text-balance text-ink">נעים להכיר</h1>
        <p className="text-pretty text-ink-2">
          אחד מכם יוצר את הבית, והשני מצטרף עם קוד ההזמנה שמופיע בהגדרות.
        </p>
      </div>
      <Card className="space-y-4">
        <Segmented
          role="radiogroup"
          aria-label="איך מתחילים"
          value={mode}
          onChange={setMode}
          options={[
            { value: 'create', label: 'בית חדש' },
            { value: 'join', label: 'הצטרפות עם קוד' },
          ]}
        />
        <form onSubmit={submit} className="space-y-4">
          <Field label="איך לקרוא לך?">
            {(id) => (
              <Input
                id={id}
                required
                autoComplete="given-name"
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
              />
            )}
          </Field>
          {mode === 'create' ? (
            <Field label="שם הבית">
              {(id) => (
                <Input id={id} value={householdName} onChange={(e) => setHouseholdName(e.target.value)} />
              )}
            </Field>
          ) : (
            <Field label="קוד הזמנה">
              {(id) => (
                <Input
                  id={id}
                  required
                  dir="ltr"
                  autoComplete="off"
                  autoCapitalize="characters"
                  className="num text-center text-xl tracking-[0.4em] uppercase"
                  maxLength={6}
                  value={code}
                  onChange={(e) => setCode(e.target.value.toUpperCase())}
                />
              )}
            </Field>
          )}
          <Button type="submit" size="lg" className="w-full" loading={busy}>
            {mode === 'create' ? 'יצירת הבית' : 'הצטרפות'}
          </Button>
        </form>
        {error != null && <ErrorBox error={error} />}
      </Card>
      <Button variant="ghost" onClick={() => supabase.auth.signOut()} className="self-center">
        יציאה מהחשבון
      </Button>
    </main>
  )
}
