import { useMemo } from 'react'
import { Search } from 'lucide-react'
import { monthKey } from '@/lib/dates'
import { Card, CardTitle } from '@/components/ui/Card'
import { EmptyState, Loading } from '@/components/ui/Feedback'
import { ListGroup } from '@/components/ui/ListGroup'
import { CategoryBreakdown } from './components/CategoryBreakdown'
import { InsightCard } from './components/InsightCard'
import { MonthlyTrend } from './components/MonthlyTrend'
import { runInsightRules } from './engine'
import { lastMonths, totalsByCategory, totalsByMonth } from './lib/aggregate'
import { INSIGHT_RULES } from './rules'
import { useInsightData } from './useInsightData'

export function InsightsPage() {
  const { data, isPending } = useInsightData()
  const insights = useMemo(() => (data ? runInsightRules(INSIGHT_RULES, data) : []), [data])
  const trend = useMemo(
    () => (data ? totalsByMonth(data.expenses, lastMonths(data.today, 6)) : []),
    [data],
  )
  const categories = useMemo(
    () =>
      data ? totalsByCategory(data.expenses, (d) => monthKey(d) === monthKey(data.today)) : {},
    [data],
  )

  if (isPending || !data) return <Loading />

  return (
    <div className="space-y-4 pb-8">
      {insights.length === 0 ? (
        <Card as="section" aria-label="תובנות">
          <EmptyState icon={Search} title="עוד אין מספיק נתונים" className="py-6">
            ככל שתשתמשו ברשימה, בהתחשבנות ובחשבונות, יופיעו כאן תובנות לחיסכון.
          </EmptyState>
        </Card>
      ) : (
        <ListGroup title="תובנות" count={insights.length}>
          {insights.map((insight) => (
            <InsightCard key={insight.id} insight={insight} variant="row" />
          ))}
        </ListGroup>
      )}
      <Card as="section" className="space-y-3">
        <CardTitle>הוצאות הבית לפי חודש</CardTitle>
        <MonthlyTrend data={trend} />
      </Card>
      <Card as="section" className="space-y-3">
        <CardTitle>לאן הלך הכסף החודש</CardTitle>
        <CategoryBreakdown totals={categories} />
      </Card>
    </div>
  )
}
