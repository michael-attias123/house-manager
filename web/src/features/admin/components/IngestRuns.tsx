import { ShoppingCart } from 'lucide-react'
import { Badge } from '@/components/ui/Badge'
import { EmptyState, ErrorBox, Loading } from '@/components/ui/Feedback'
import { ListGroup, ListRow } from '@/components/ui/ListGroup'
import type { Tone } from '@/components/ui/tones'
import { useChains } from '@/features/prices/hooks'
import type { IngestRun } from '@/lib/db-types'
import { useIngestRuns } from '../hooks'
import {
  formatDateTime,
  INGEST_STATUS_LABELS,
  ingestErrorLabel,
  summarizeIngest,
} from '../lib/admin'
import { Count } from './Count'

const STATUS_TONE: Record<IngestRun['status'], Tone> = {
  ok: 'positive',
  partial: 'warning',
  failed: 'negative',
  running: 'neutral',
}

export function IngestRuns() {
  const runs = useIngestRuns()
  const chains = useChains()
  const chainName = (id: string) => chains.data?.find((c) => c.id === id)?.name ?? id

  if (runs.isPending) return <Loading />
  if (runs.error) return <ErrorBox error={runs.error} />
  if (runs.data.length === 0) return <EmptyState icon={ShoppingCart} title="עוד לא היו עדכונים" />

  return (
    <ListGroup aria-label="עדכוני מחירים">
      {runs.data.map((run) => {
        const summary = summarizeIngest(run.stats)
        return (
          <ListRow
            key={run.id}
            title={<span className="num">{formatDateTime(run.started_at)}</span>}
            meta={
              run.status !== 'running' ? (
                <>
                  <Count n={summary.storesOk} one="סניף" many="סניפים" /> ·{' '}
                  <Count n={summary.items} one="מוצר" many="מוצרים" />
                </>
              ) : undefined
            }
            trailing={
              <Badge tone={STATUS_TONE[run.status]}>{INGEST_STATUS_LABELS[run.status]}</Badge>
            }
          >
            {summary.problems.length > 0 && (
              <ul className="space-y-0.5 px-4 pb-3 text-xs break-words text-ink-2">
                {summary.problems.map((p, i) => (
                  <li key={i}>
                    {chainName(p.chain)}
                    {p.store && ` · ${p.store}`}: {ingestErrorLabel(p.error)}
                  </li>
                ))}
              </ul>
            )}
          </ListRow>
        )
      })}
    </ListGroup>
  )
}
