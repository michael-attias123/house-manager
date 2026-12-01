import { useId, useState, type ReactNode } from 'react'
import { Bell, BellOff, Send } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { ErrorBox, Spinner } from '@/components/ui/Feedback'
import { ListGroup } from '@/components/ui/ListGroup'
import { Notice } from '@/components/ui/Notice'
import { SectionHeader } from '@/components/ui/SectionHeader'
import { Switch } from '@/components/ui/Switch'
import { useToast } from '@/components/ui/Toast'
import { useIsAdmin } from '@/features/admin/hooks'
import { useHousehold } from '@/features/household/HouseholdProvider'
import {
  useDisablePush,
  useEnablePush,
  useNotificationPrefs,
  usePushDevice,
  useSendTestNotification,
  useSetPref,
  VAPID_PUBLIC_KEY,
} from './hooks'
import { PREF_TITLES, prefKeysFor, prefsOrDefault, type PrefKey } from './lib/prefs'
import { pushSupport } from './lib/push'

const DEMO = import.meta.env.VITE_DEMO === '1'

const DESCRIPTIONS: Record<PrefKey, ReactNode> = {
  bills: (
    <>
      בבוקר, <span className="num">3</span> ימים לפני מועד תשלום וביום עצמו, וכשהוראת קבע נרשמת.
    </>
  ),
  chores: (
    <>
      בכל בוקר ב-<span className="num">08:00</span>: המטלות להיום שלך או של כולם.
    </>
  ),
  partner: 'הוצאה שיש לך חלק בה, העברה אליך או קנייה שהסתיימה, ברגע שנרשמו.',
  weekly: (
    <>
      ביום שישי ב-<span className="num">09:00</span>: כמה הוצאתם השבוע ומה היתרה.
    </>
  ),
  going_out: 'כשהצעה שלכם אושרה או נדחתה.',
  admin: 'כשטעינת המחירים נכשלת או מסתיימת רק בחלקה, וכשמגיעה הצעה חדשה ללאן יוצאים.',
}

/** Settings section: turning push on for this device, and choosing what to get. */
export default function NotificationsCard() {
  const headingId = useId()
  return (
    <section aria-labelledby={headingId}>
      <SectionHeader title="התראות" headingId={headingId} />
      <p className="px-1 pb-3 text-sm text-pretty text-ink-2">
        תזכורות לחשבונות ולמטלות, ומה שנרשם בבית, גם בלי לפתוח את האפליקציה.
      </p>
      <div className="space-y-3">{DEMO ? <DemoContent /> : <DeviceContent />}</div>
    </section>
  )
}

function DemoContent() {
  return (
    <>
      <Notice>התראות לא זמינות בדמו. הבחירה כאן נשמרת רק בדפדפן הזה.</Notice>
      <Preferences />
    </>
  )
}

function DeviceContent() {
  const [support] = useState(() => pushSupport())
  const ready = support === 'ready' && VAPID_PUBLIC_KEY !== null
  const device = usePushDevice(ready)
  const enable = useEnablePush()
  const disable = useDisablePush()

  if (support === 'unsupported') return <Notice>הטלפון או הדפדפן הזה לא תומכים בהתראות.</Notice>
  if (support === 'ios-needs-install') {
    return (
      <Notice>
        באייפון התראות עובדות רק מהאייקון במסך הבית: פותחים את האתר בספארי ← שיתוף ← הוספה למסך
        הבית, ונכנסים משם.
      </Notice>
    )
  }
  if (!VAPID_PUBLIC_KEY) {
    return (
      <Notice>
        התראות עוד לא הוגדרו (ההוראות ב-<code dir="ltr">docs/setup.md</code>).
      </Notice>
    )
  }
  if (device.isPending) return <Spinner />
  if (device.error) return <ErrorBox error={device.error} />

  if (device.data.permission === 'denied') {
    return (
      <Notice tone="warning" title="ההתראות חסומות בטלפון הזה">
        <p>כדי לאפשר אותן:</p>
        <ul className="list-disc space-y-1 ps-5">
          <li>אייפון: הגדרות ← הודעות ← הבית ← אישור הודעות.</li>
          <li>אנדרואיד: לחיצה ארוכה על האייקון ← פרטי האפליקציה ← התראות.</li>
          <li>דפדפן במחשב: סמל המנעול ליד הכתובת ← התראות ← לאפשר.</li>
        </ul>
        <p>אחר כך חוזרים לכאן.</p>
      </Notice>
    )
  }

  if (!device.data.subscribed) {
    return (
      <div className="space-y-2">
        {/* requestPermission() is called right in the tap: iOS ignores it later. */}
        <Button
          className="w-full"
          onClick={() => enable.mutate(Notification.requestPermission())}
          loading={enable.isPending}
        >
          <Bell size={18} aria-hidden />
          הפעלת התראות בטלפון הזה
        </Button>
        <p className="px-1 text-sm text-ink-2">
          אחרי ההפעלה בוחרים אילו התראות לקבל. עד אז כולן כבויות.
        </p>
        {enable.error && <ErrorBox error={enable.error} />}
      </div>
    )
  }

  return (
    <>
      <Notice tone="positive" icon={Bell}>
        הטלפון הזה מקבל התראות
      </Notice>
      <Preferences />
      <Button
        variant="ghost"
        className="w-full"
        onClick={() => disable.mutate()}
        loading={disable.isPending}
      >
        <BellOff size={18} aria-hidden />
        כיבוי בטלפון הזה
      </Button>
      {disable.error && <ErrorBox error={disable.error} />}
    </>
  )
}

function Preferences() {
  const { user } = useHousehold()
  const prefs = useNotificationPrefs()
  const setPref = useSetPref()
  const isAdmin = useIsAdmin()
  const test = useSendTestNotification()
  const { toast } = useToast()
  // The tapped value until the save settles: a controlled switch would
  // otherwise flick back for a frame before the cache catches up.
  const [saving, setSaving] = useState<Partial<Record<PrefKey, boolean>>>({})

  if (prefs.isPending) return <Spinner />
  if (prefs.error) return <ErrorBox error={prefs.error} />
  const current = { ...prefsOrDefault(prefs.data, user.id), ...saving }

  function toggle(key: PrefKey, value: boolean) {
    setSaving((s) => ({ ...s, [key]: value }))
    // mutateAsync settles for every call (mutate's own callbacks only for the
    // last one). A failure is shown below, and the cache is rolled back.
    setPref
      .mutateAsync({ key, value })
      .catch(() => undefined)
      .finally(() =>
        setSaving((s) => {
          const rest = { ...s }
          delete rest[key]
          return rest
        }),
      )
  }

  function sendTest() {
    test
      .mutateAsync()
      .then(() =>
        toast(
          DEMO
            ? 'בדמו לא מגיעה התראה.'
            : 'ההתראה נשלחה. היא אמורה להגיע לכל הטלפונים שלך תוך כמה שניות.',
          { tone: 'positive' },
        ),
      )
      .catch(() => undefined)
  }

  return (
    <div className="space-y-3">
      <ListGroup
        aria-label="אילו התראות לקבל"
        footer={
          <>
            הבחירה חלה על כל המכשירים שלך. ההפעלה עצמה נעשית בכל טלפון בנפרד. בין{' '}
            <span className="num">22:00</span> ל-<span className="num">07:00</span> לא נשלחות
            התראות, ומה שקרה בלילה מגיע ב-<span className="num">07:30</span>.
          </>
        }
      >
        {prefKeysFor(isAdmin.data === true).map((key) => (
          <li key={key} className="px-4 py-1.5">
            <Switch
              checked={current[key]}
              onCheckedChange={(value) => toggle(key, value)}
              label={<span className="font-medium">{PREF_TITLES[key]}</span>}
              description={DESCRIPTIONS[key]}
            />
          </li>
        ))}
      </ListGroup>
      {setPref.error && <ErrorBox error={setPref.error} />}
      <Button variant="secondary" className="w-full" onClick={sendTest} loading={test.isPending}>
        <Send size={18} aria-hidden />
        שליחת התראת בדיקה
      </Button>
      {test.error && <ErrorBox error={test.error} />}
    </div>
  )
}
