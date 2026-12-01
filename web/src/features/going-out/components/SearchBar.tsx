import { Search, X } from 'lucide-react'
import { Input } from '@/components/ui/Field'

/** The place search above the list; ✕ clears it and closes the bar. */
export function SearchBar({
  value,
  onChange,
  onClose,
}: {
  value: string
  onChange: (value: string) => void
  onClose: () => void
}) {
  return (
    <div className="relative">
      <Search
        size={18}
        className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-ink-3"
        aria-hidden
      />
      <Input
        autoFocus
        type="search"
        enterKeyHint="search"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={(e) => e.key === 'Escape' && onClose()}
        placeholder="שם, רחוב או סוג אוכל"
        aria-label="חיפוש מקום"
        className="min-h-11 ps-10 pe-11"
      />
      <button
        type="button"
        onClick={onClose}
        aria-label="סגירת החיפוש"
        className="absolute inset-y-0 end-0 flex w-11 items-center justify-center rounded-control text-ink-3 outline-none hover:text-ink focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-focus active:bg-surface-2"
      >
        <X size={18} aria-hidden />
      </button>
    </div>
  )
}
