import { ErrorBoundary } from '@/components/ErrorBoundary'
import { homeSections } from './features'
import { TodaySection } from './home/TodaySection'

const SECTIONS = homeSections(TodaySection)

/**
 * Home: who owes whom in one sentence, what is due today (ticked in place),
 * the shopping list, then the quieter cards. The title row is the layout's.
 */
export function DashboardPage() {
  return (
    <div className="space-y-2">
      {SECTIONS.map(({ id, Widget }) => (
        <ErrorBoundary key={id}>
          <Widget />
        </ErrorBoundary>
      ))}
    </div>
  )
}
