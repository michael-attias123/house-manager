import { Fragment, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { Martini } from 'lucide-react'
import { Card, CardTitle } from '@/components/ui/Card'
import { ForwardIcon } from '@/components/ui/Chevrons'
import { useMySuggestions } from './hooks'
import { groupByStatus, mySuggestions, summaryParts } from './lib/mine'

/** Settings section: the household's going-out suggestions, one tap from their page. */
export default function SuggestionsSettingsCard() {
  const mine = useMySuggestions()
  const parts = useMemo(
    () => summaryParts(groupByStatus(mine.data ? mySuggestions(mine.data, []) : [])),
    [mine.data],
  )

  return (
    <Card className="space-y-3">
      <div className="space-y-1">
        <CardTitle>ההצעות שלי</CardTitle>
        <p className="text-sm text-ink-2">
          {mine.isPending
            ? 'דילים ומקומות שהבית הציע ללאן יוצאים.'
            : parts.length === 0
              ? 'עוד לא הצעתם כלום. מוסיפים דיל במסך לאן יוצאים.'
              : parts.map(([n, word], i) => (
                  <Fragment key={word}>
                    {i > 0 && ' · '}
                    <span className="num">{n}</span> {word}
                  </Fragment>
                ))}
        </p>
      </div>
      <Link
        to="/going-out/suggestions"
        className="flex min-h-11 items-center gap-3 rounded-control bg-surface-2 px-4 font-medium text-ink outline-none transition-colors duration-(--dur-fast) hover:bg-line focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
      >
        <Martini size={18} className="shrink-0 text-accent-ink" aria-hidden />
        <span className="flex-1">ההצעות ותגובות המנהל</span>
        <ForwardIcon size={18} className="text-ink-3" />
      </Link>
    </Card>
  )
}
