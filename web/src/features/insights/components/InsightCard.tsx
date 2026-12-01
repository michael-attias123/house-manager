import { Link } from 'react-router-dom'
import { cn } from '@/lib/cn'
import { Card } from '@/components/ui/Card'
import { ForwardIcon } from '@/components/ui/Chevrons'
import { EmojiIcon } from '@/components/ui/EmojiIcon'
import { IconTile } from '@/components/ui/IconTile'
import type { Tone } from '@/components/ui/tones'
import type { Insight } from '../types'

/** Each tone is a tint on the icon and a name for screen readers; no stripe, no label above the title. */
const toneStyles: Record<Insight['tone'], { tone: Tone; label: string }> = {
  warning: { tone: 'warning', label: 'לתשומת לב' },
  tip: { tone: 'accent', label: 'טיפ' },
  good: { tone: 'positive', label: 'חדשות טובות' },
  info: { tone: 'info', label: 'לידיעה' },
}

interface InsightCardProps {
  insight: Insight
  /** 'card' (default) stands alone; 'row' is an `<li>` inside a ListGroup. */
  variant?: 'card' | 'row'
}

export function InsightCard({ insight, variant = 'card' }: InsightCardProps) {
  const tone = toneStyles[insight.tone]
  const content = (
    <>
      <IconTile
        icon={<EmojiIcon emoji={insight.icon} size={20} />}
        tone={tone.tone}
        label={tone.label}
      />
      <div className="min-w-0 flex-1">
        <h3 className="leading-snug font-medium text-pretty text-ink">{insight.title}</h3>
        {insight.body && (
          <p className="mt-1 text-sm leading-relaxed text-pretty text-ink-2">{insight.body}</p>
        )}
        {insight.link && (
          <Link
            to={insight.link.to}
            className="-ms-2 mt-0.5 inline-flex min-h-11 items-center gap-0.5 rounded-control px-2 text-sm font-medium text-accent-ink transition-colors duration-(--dur-fast) hover:bg-accent-soft focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
          >
            {insight.link.label}
            <ForwardIcon size={16} />
          </Link>
        )}
      </div>
    </>
  )
  if (variant === 'row') {
    return <li className={cn('flex gap-3 px-4 pt-3', insight.link ? 'pb-1' : 'pb-3')}>{content}</li>
  }
  const layout = cn('flex gap-3', insight.link && 'pb-1.5')
  return (
    <Card as="article" className={layout}>
      {content}
    </Card>
  )
}
