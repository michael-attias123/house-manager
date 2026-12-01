import { useId } from 'react'
import { cn } from '@/lib/cn'
import { EmojiIcon } from '@/components/ui/EmojiIcon'
import { SHOPPING_CATEGORIES } from '../lib/categories'

interface CategoryPickerProps {
  value: string
  onChange: (category: string) => void
  className?: string
}

/** The departments as a radio group of labelled tiles; arrow keys move between them. */
export function CategoryPicker({ value, onChange, className }: CategoryPickerProps) {
  const name = useId()
  const legendId = `${name}-legend`
  return (
    <fieldset className={cn('space-y-1.5', className)} aria-labelledby={legendId}>
      <legend id={legendId} className="text-sm font-medium text-ink-2">
        מחלקה
      </legend>
      <div className="grid grid-cols-2 gap-2">
        {SHOPPING_CATEGORIES.map((c) => (
          <label
            key={c.id}
            className={cn(
              'flex min-h-12 cursor-pointer items-center gap-2.5 rounded-control border px-3 text-sm transition-colors duration-(--dur-fast) ease-out-soft select-none',
              'border-line text-ink hover:bg-surface-2/60',
              'has-checked:border-accent has-checked:bg-accent-soft has-checked:text-accent-ink',
              'has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-focus',
            )}
          >
            <input
              type="radio"
              name={name}
              value={c.id}
              checked={value === c.id}
              onChange={() => onChange(c.id)}
              className="sr-only"
            />
            <EmojiIcon emoji={c.emoji} size={18} className="text-ink-2" />
            <span className="min-w-0 flex-1">{c.label}</span>
          </label>
        ))}
      </div>
    </fieldset>
  )
}
