import { Link } from 'react-router-dom'
import { ShieldCheck } from 'lucide-react'
import { Card, CardTitle } from '@/components/ui/Card'
import { ForwardIcon } from '@/components/ui/Chevrons'
import { useIsAdmin } from './hooks'

/** Settings section; shown only to admins (app_admins). */
export default function AdminSettingsCard() {
  const isAdmin = useIsAdmin()
  if (isAdmin.data !== true) return null
  return (
    <Card className="space-y-3">
      <div className="space-y-1">
        <CardTitle>ניהול האפליקציה</CardTitle>
        <p className="text-sm text-ink-2">
          רשימת ההרשמה, בתים, משתמשים, עדכוני מחירים והצעות ללאן יוצאים.
        </p>
      </div>
      <Link
        to="/admin"
        className="flex min-h-11 items-center gap-3 rounded-control bg-surface-2 px-4 font-medium text-ink outline-none transition-colors duration-(--dur-fast) hover:bg-line focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
      >
        <ShieldCheck size={18} className="shrink-0 text-accent-ink" aria-hidden />
        <span className="flex-1">פתיחת מסך הניהול</span>
        <ForwardIcon size={18} className="text-ink-3" />
      </Link>
    </Card>
  )
}
