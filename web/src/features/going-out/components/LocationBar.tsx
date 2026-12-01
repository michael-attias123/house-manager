import { LocateFixed, MapPin, RotateCw } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { Spinner } from '@/components/ui/Feedback'
import type { LocationValue } from '../hooks'

const FROM_CENTER = 'המרחקים ממרכז העיר'

/** Where the distances are measured from; asks for the location only on a tap. One 44px row. */
export function LocationBar({ location }: { location: LocationValue }) {
  const { state, request } = location
  const refresh = (
    <Button
      variant="ghost"
      size="icon"
      className="h-11 w-11"
      onClick={request}
      aria-label="רענון המיקום"
    >
      <RotateCw size={18} />
    </Button>
  )
  return (
    <div
      className="flex min-h-11 flex-wrap items-center gap-x-2 gap-y-1 text-sm text-ink-2"
      role="status"
    >
      {state === 'idle' && (
        <>
          <Button variant="secondary" onClick={request} className="text-sm">
            <LocateFixed size={18} />
            לפי המיקום שלי
          </Button>
          <span>{FROM_CENTER}</span>
        </>
      )}
      {state === 'asking' && (
        <>
          <Spinner className="h-4 w-4" />
          <span>מאתרים את המיקום…</span>
        </>
      )}
      {state === 'granted' && (
        <>
          <span className="flex items-center gap-1.5">
            <MapPin size={16} className="shrink-0 text-accent-ink" aria-hidden />
            לפי המיקום שלך
          </span>
          {refresh}
        </>
      )}
      {state === 'denied' && (
        <span className="flex items-center gap-1.5">
          <MapPin size={16} className="shrink-0 text-ink-3" aria-hidden />
          אין הרשאת מיקום. {FROM_CENTER}
        </span>
      )}
      {state === 'outside' && (
        <>
          <span className="flex min-w-0 flex-1 items-center gap-1.5">
            <MapPin size={16} className="shrink-0 text-ink-3" aria-hidden />
            המיקום מחוץ לבאר שבע. {FROM_CENTER}
          </span>
          {refresh}
        </>
      )}
      {state === 'error' && (
        <>
          <span>המיקום לא זמין כרגע. {FROM_CENTER}</span>
          <Button variant="ghost" onClick={request} className="text-sm">
            לנסות שוב
          </Button>
        </>
      )}
    </div>
  )
}
