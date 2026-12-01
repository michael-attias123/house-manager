import { useId, useMemo } from 'react'
import { Link } from 'react-router-dom'
import { cn } from '@/lib/cn'
import { Card } from '@/components/ui/Card'
import { ForwardIcon } from '@/components/ui/Chevrons'
import { EmojiIcon } from '@/components/ui/EmojiIcon'
import { IconTile } from '@/components/ui/IconTile'
import { SectionAction, SectionHeader } from '@/components/ui/SectionHeader'
import { focusRing, type Tone } from '@/components/ui/tones'
import { runInsightRules } from './engine'
import { INSIGHT_RULES } from './rules'
import type { InsightTone } from './types'
import { useInsightData } from './useInsightData'

const TONES: Record<InsightTone, Tone> = {
  warning: 'warning',
  tip: 'accent',
  good: 'positive',
  info: 'info',
}

/** Home: the single most important insight, compact. */
export function InsightsWidget() {
  const { data } = useInsightData()
  const headingId = useId()
  const top = useMemo(() => (data ? runInsightRules(INSIGHT_RULES, data)[0] : undefined), [data])
  if (!top) return null

  return (
    <section aria-labelledby={headingId}>
      <SectionHeader
        title="תובנה"
        headingId={headingId}
        action={
          <SectionAction to="/insights">
            כל התובנות
            <ForwardIcon size={16} />
          </SectionAction>
        }
      />
      <Card className="flex gap-3 py-3">
        <IconTile tone={TONES[top.tone]} icon={<EmojiIcon emoji={top.icon} />} />
        <div className="min-w-0 flex-1 space-y-0.5">
          <p className="leading-snug font-medium text-ink">{top.title}</p>
          {top.body && <p className="text-sm text-ink-2">{top.body}</p>}
          {top.link && (
            <Link
              to={top.link.to}
              className={cn(
                focusRing,
                '-ms-1 inline-flex min-h-11 items-center gap-1 rounded-control px-1 text-sm font-medium text-accent-ink',
              )}
            >
              {top.link.label}
              <ForwardIcon size={16} />
            </Link>
          )}
        </div>
      </Card>
    </section>
  )
}
