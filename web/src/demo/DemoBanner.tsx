import { RotateCcw } from 'lucide-react'
import { cn } from '@/lib/cn'
import { focusRing, hitArea } from '@/components/ui/styles'
import { DEMO_USERS } from './seed'
import { currentUserId, resetDemo, switchUser } from './store'

/** Demo-only strip: whose phone you are looking at, and a reset. */
export default function DemoBanner() {
  const me = currentUserId()
  return (
    <div className="border-b border-line bg-info-soft text-ink">
      <div className="mx-auto flex max-w-lg items-center gap-2 px-4 py-1 text-xs">
        <span className="font-semibold text-info">דמו</span>
        <span className="min-w-0 flex-1 truncate text-ink-2">נתונים לדוגמה, נשמרים רק בדפדפן הזה</span>
        <span className="text-ink-2" id="demo-phone">
          הטלפון של
        </span>
        <div role="group" aria-labelledby="demo-phone" className="flex gap-1">
          {DEMO_USERS.map((u) => (
            <button
              key={u.id}
              type="button"
              onClick={() => u.id !== me && switchUser(u.id)}
              aria-pressed={u.id === me}
              className={cn(
                hitArea,
                focusRing,
                'rounded-full px-2.5 py-1 font-medium transition-colors duration-(--dur-fast)',
                u.id === me ? 'bg-accent text-on-accent' : 'text-ink-2 hover:bg-surface/60 hover:text-ink',
              )}
            >
              {u.name}
            </button>
          ))}
        </div>
        <button
          type="button"
          onClick={resetDemo}
          aria-label="איפוס הדמו"
          title="איפוס הדמו"
          className={cn(hitArea, focusRing, 'rounded-full p-1.5 text-ink-2 hover:text-ink')}
        >
          <RotateCcw size={14} aria-hidden />
        </button>
      </div>
    </div>
  )
}
