import { Suspense, useId, useState } from 'react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { Check, Copy, LogOut, RefreshCw, Share2 } from 'lucide-react'
import { supabase } from '@/lib/supabase'
import { cn } from '@/lib/cn'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { ConfirmButton } from '@/components/ui/ConfirmButton'
import { Field, Input } from '@/components/ui/Field'
import { ErrorBox } from '@/components/ui/Feedback'
import { IconTile } from '@/components/ui/IconTile'
import { ListGroup, ListRow } from '@/components/ui/ListGroup'
import { MemberAvatar } from '@/components/ui/MemberAvatar'
import { SectionHeader } from '@/components/ui/SectionHeader'
import { useToast } from '@/components/ui/Toast'
import { ErrorBoundary } from '@/components/ErrorBoundary'
import { FEATURES } from '@/app/features'
import { forgetThisDevice } from '@/features/notifications/api'
import { addPlaceholderMember, regenerateInviteCode, renameHousehold, updateMember } from './api'
import { householdKeys, useHousehold } from './HouseholdProvider'
import { MEMBER_COLORS } from './lib/colors'

export function SettingsPage() {
  const { household, members, me, partner, user } = useHousehold()
  const queryClient = useQueryClient()
  const { toast } = useToast()
  const [householdName, setHouseholdName] = useState(household.name)
  const [myName, setMyName] = useState(me?.display_name ?? '')
  const [myShare, setMyShare] = useState(me?.default_share_pct ?? 50)
  const [copied, setCopied] = useState(false)
  const [partnerName, setPartnerName] = useState('')
  const colorLabelId = useId()
  const inviteId = useId()

  const refresh = () =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: householdKeys.members(household.id) }),
      queryClient.invalidateQueries({ queryKey: householdKeys.mine(user.id) }),
    ])

  const save = useMutation({
    mutationFn: async () => {
      if (householdName.trim() && householdName !== household.name) {
        await renameHousehold(household.id, householdName.trim())
      }
      if (me && myName.trim() && myName !== me.display_name) {
        await updateMember(household.id, me.user_id, { display_name: myName.trim() })
      }
      if (me && partner && myShare !== me.default_share_pct) {
        await updateMember(household.id, me.user_id, { default_share_pct: myShare })
        await updateMember(household.id, partner.user_id, { default_share_pct: 100 - myShare })
      }
    },
    onSuccess: async () => {
      await refresh()
      toast('הפרטים נשמרו', { tone: 'positive' })
    },
  })

  const setColor = useMutation({
    mutationFn: (color: string) => updateMember(household.id, user.id, { color }),
    onSuccess: refresh,
  })

  const addPartner = useMutation({
    mutationFn: () => addPlaceholderMember(household.id, partnerName.trim()),
    onSuccess: async () => {
      setPartnerName('')
      await refresh()
      toast('השם נוסף לבית', { tone: 'positive' })
    },
  })

  const regenerate = useMutation({
    mutationFn: () => regenerateInviteCode(household.id),
    onSuccess: async () => {
      await refresh()
      toast('יש קוד הזמנה חדש. הקוד הקודם כבר לא עובד.')
    },
  })

  const inviteText = `הצטרפות לבית "${household.name}" באפליקציה: ${window.location.origin}\nקוד הזמנה: ${household.invite_code}`

  async function share() {
    if (navigator.share) {
      await navigator.share({ text: inviteText }).catch(() => undefined)
    } else {
      await navigator.clipboard.writeText(inviteText)
      setCopied(true)
      toast('ההזמנה הועתקה')
      setTimeout(() => setCopied(false), 2000)
    }
  }

  const currentColor = setColor.isPending ? setColor.variables : me?.color

  return (
    <div className="space-y-3">
      <ListGroup title="חברי הבית" count={members.length}>
        {members.map((m) => (
          <ListRow
            key={m.user_id}
            leading={
              <span aria-hidden className="flex">
                <MemberAvatar member={m} />
              </span>
            }
            title={m.user_id === user.id ? `${m.display_name} (אני)` : m.display_name}
            meta={m.is_placeholder ? 'בלי חשבון עדיין' : undefined}
            trailing={
              <span className="text-sm text-ink-2">
                <span className="sr-only">חלק בהוצאות: </span>
                <span className="num">{m.default_share_pct}%</span>
              </span>
            }
          />
        ))}
      </ListGroup>

      {members.length < 2 && (
        <Card className="space-y-3">
          <p className="text-sm text-pretty text-ink">
            שולחים את קוד ההזמנה לאדם השני בבית. אחרי הכניסה לאפליקציה בוחרים "הצטרפות עם קוד".
          </p>
          <p className="text-sm text-pretty text-ink-2">
            אפשר גם להוסיף את השם כבר עכשיו ולרשום עליו הוצאות. בהצטרפות עם הקוד, הכל עובר לחשבון.
          </p>
          <form
            className="flex items-end gap-2"
            onSubmit={(e) => {
              e.preventDefault()
              if (partnerName.trim()) addPartner.mutate()
            }}
          >
            <Field label="השם של האדם השני בבית" className="flex-1">
              {(id) => (
                <Input id={id} value={partnerName} onChange={(e) => setPartnerName(e.target.value)} />
              )}
            </Field>
            <Button
              type="submit"
              variant="secondary"
              disabled={!partnerName.trim()}
              loading={addPartner.isPending}
            >
              הוספה
            </Button>
          </form>
          {addPartner.error && <ErrorBox error={addPartner.error} />}
        </Card>
      )}

      <section aria-labelledby={inviteId}>
        <SectionHeader title="קוד הזמנה" headingId={inviteId} />
        <Card className="space-y-3">
          <p
            className="num rounded-control bg-surface-2 py-3 text-center text-2xl font-semibold tracking-[0.3em] text-ink"
            aria-label={`קוד ההזמנה: ${household.invite_code.split('').join(' ')}`}
          >
            {household.invite_code}
          </p>
          <p className="text-sm text-pretty text-ink-2">
            כדי להצטרף, בוחרים "הצטרפות עם קוד" ומקלידים את הקוד.
          </p>
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" onClick={share} className="flex-1">
              {copied ? <Copy size={18} aria-hidden /> : <Share2 size={18} aria-hidden />}
              שליחת הזמנה
            </Button>
            <ConfirmButton
              variant="ghost"
              confirmLabel="להחליף את הקוד?"
              onConfirm={() => regenerate.mutate()}
              loading={regenerate.isPending}
            >
              <RefreshCw size={18} aria-hidden />
              קוד חדש
            </ConfirmButton>
          </div>
          {regenerate.error && <ErrorBox error={regenerate.error} />}
        </Card>
      </section>

      <section aria-labelledby={`${inviteId}-details`}>
        <SectionHeader title="פרטים" headingId={`${inviteId}-details`} />
        <Card className="space-y-4">
          <Field label="שם הבית">
            {(id) => (
              <Input id={id} value={householdName} onChange={(e) => setHouseholdName(e.target.value)} />
            )}
          </Field>
          <Field label="השם שלי">
            {(id) => <Input id={id} value={myName} onChange={(e) => setMyName(e.target.value)} />}
          </Field>
          <div className="space-y-1.5">
            <span id={colorLabelId} className="block text-sm font-medium text-ink-2">
              הצבע שלי
            </span>
            <div role="group" aria-labelledby={colorLabelId} className="-mx-1 flex flex-wrap">
              {MEMBER_COLORS.map(({ value, label }) => {
                const selected = currentColor === value
                return (
                  <button
                    key={value}
                    type="button"
                    aria-label={label}
                    aria-pressed={selected}
                    title={label}
                    onClick={() => setColor.mutate(value)}
                    className="group grid size-11 place-items-center rounded-full outline-none"
                  >
                    <span
                      className={cn(
                        'grid size-8 place-items-center rounded-full transition-[box-shadow] duration-(--dur-fast) ease-out-soft',
                        'group-focus-visible:outline-2 group-focus-visible:outline-offset-2 group-focus-visible:outline-focus',
                      )}
                      style={{
                        backgroundColor: value,
                        boxShadow: selected
                          ? `0 0 0 2px var(--surface), 0 0 0 4px ${value}`
                          : undefined,
                      }}
                    >
                      {selected && <Check size={16} strokeWidth={3} className="text-white" aria-hidden />}
                    </span>
                  </button>
                )
              })}
            </div>
            {setColor.error && <ErrorBox error={setColor.error} />}
          </div>
          {partner && (
            <Field
              label="חלוקת הוצאות ברירת מחדל"
              hint="משמש לחלוקת קניות וחשבונות. בכל הוצאה אפשר לבחור אחרת."
            >
              {(id) => (
                <div className="space-y-1">
                  <input
                    id={id}
                    type="range"
                    min={0}
                    max={100}
                    step={5}
                    value={myShare}
                    aria-valuetext={`${me?.display_name ?? ''} ${myShare}%, ${partner.display_name} ${100 - myShare}%`}
                    onChange={(e) => setMyShare(Number(e.target.value))}
                    className="h-11 w-full accent-accent"
                  />
                  <div className="flex justify-between text-sm text-ink">
                    <span>
                      {me?.display_name} <span className="num font-medium">{myShare}%</span>
                    </span>
                    <span>
                      {partner.display_name} <span className="num font-medium">{100 - myShare}%</span>
                    </span>
                  </div>
                </div>
              )}
            </Field>
          )}
          <Button onClick={() => save.mutate()} loading={save.isPending} className="w-full">
            שמירה
          </Button>
          {save.error && <ErrorBox error={save.error} />}
        </Card>
      </section>

      {FEATURES.filter((f) => f.SettingsSection).map(({ id, SettingsSection }) => (
        <ErrorBoundary key={id}>
          <Suspense fallback={null}>{SettingsSection && <SettingsSection />}</Suspense>
        </ErrorBoundary>
      ))}

      <ListGroup aria-label="חשבון" className="mt-6">
        <ListRow
          leading={<IconTile icon={LogOut} tone="neutral" />}
          title="יציאה מהחשבון"
          onClick={async () => {
            await forgetThisDevice()
            await supabase.auth.signOut()
          }}
        />
      </ListGroup>
    </div>
  )
}
