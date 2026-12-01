import { CreditCard, Search, Tag } from 'lucide-react'
import { Chip } from '@/components/ui/Chip'
import { Segmented } from '@/components/ui/Segmented'
import { cn } from '@/lib/cn'
import { KIND_FILTERS, type KindFilter } from '../lib/kinds'
import type { Filters } from '../lib/rank'

const control =
  'outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus'

/**
 * הכל · ברים · מסעדות · בתי קפה (one of them), then "רק עם דיל" and
 * "כרטיס חבר" on top of any, and the search button (hidden while the search
 * bar is open). Everything is 44px tall.
 */
export function FilterChips({
  value,
  onChange,
  onSearch,
}: {
  value: Filters
  onChange: (value: Filters) => void
  onSearch?: () => void
}) {
  return (
    <div className="space-y-2">
      <Segmented<KindFilter>
        role="radiogroup"
        aria-label="סוג המקום"
        value={value.kind}
        onChange={(kind) => onChange({ ...value, kind })}
        options={KIND_FILTERS.map((f) => ({ value: f.value, label: f.label }))}
        className="[&>button]:px-2 [&>button]:whitespace-nowrap"
      />
      <div className="flex items-center gap-2">
        <div className="flex min-w-0 flex-1 flex-wrap gap-2" role="group" aria-label="סינון">
          <Chip
            className="h-11"
            selected={value.dealsOnly}
            onClick={() => onChange({ ...value, dealsOnly: !value.dealsOnly })}
          >
            <Tag size={16} aria-hidden />
            רק עם דיל
          </Chip>
          <Chip
            className="h-11"
            selected={value.memberCard}
            onClick={() => onChange({ ...value, memberCard: !value.memberCard })}
          >
            <CreditCard size={16} aria-hidden />
            כרטיס חבר
          </Chip>
        </div>
        {onSearch && (
          <button
            type="button"
            onClick={onSearch}
            aria-label="חיפוש מקום"
            className={cn(
              control,
              'flex size-11 shrink-0 items-center justify-center rounded-full border border-line bg-surface text-ink-2 transition-colors duration-(--dur-fast) hover:text-ink active:bg-surface-2',
            )}
          >
            <Search size={20} aria-hidden />
          </button>
        )}
      </div>
    </div>
  )
}
