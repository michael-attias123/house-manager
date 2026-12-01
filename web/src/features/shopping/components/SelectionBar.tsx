import { Trash2, X } from 'lucide-react'
import { Button } from '@/components/ui/Button'

interface SelectionBarProps {
  count: number
  total: number
  onSelectAll: () => void
  onDelete: () => void
  onCancel: () => void
}

/**
 * Floats above the bottom navigation, in place of the add bar, while items are being selected.
 * Deleting needs no confirmation: the toast that follows can bring the items back.
 */
export function SelectionBar({ count, total, onSelectAll, onDelete, onCancel }: SelectionBarProps) {
  return (
    <div className="fixed inset-x-0 bottom-(--float-bottom) z-(--z-fab) px-4">
      <div
        role="toolbar"
        aria-label="פריטים נבחרים"
        className="mx-auto flex max-w-lg items-center gap-2 rounded-card border border-line bg-surface p-1.5 shadow-raised"
      >
        <Button variant="ghost" size="icon" className="size-11" onClick={onCancel} aria-label="ביטול הבחירה">
          <X size={20} />
        </Button>
        <span className="flex-1 text-sm font-medium text-ink" aria-live="polite">
          {count === 0 ? (
            'בוחרים פריטים'
          ) : (
            <>
              נבחרו <span className="num">{count}</span>
            </>
          )}
        </span>
        {count < total && (
          <Button variant="ghost" onClick={onSelectAll}>
            בחירת הכל
          </Button>
        )}
        <Button variant="secondary" onClick={onDelete} disabled={count === 0}>
          <Trash2 size={18} className="text-negative" />
          מחיקה
        </Button>
      </div>
    </div>
  )
}
