import { useLayoutEffect, useMemo, useRef, useState, type FocusEvent, type FormEvent, type ReactNode } from 'react'
import { Plus } from 'lucide-react'
import type { FrequentItem, ListItem } from '@/lib/db-types'
import { Button } from '@/components/ui/Button'
import { Chip } from '@/components/ui/Chip'
import { EmojiIcon } from '@/components/ui/EmojiIcon'
import { Input } from '@/components/ui/Field'
import { getCategory, parseItemInput } from '../lib/categories'

interface AddItemBarProps {
  items: ListItem[]
  frequent: FrequentItem[]
  onAdd: (text: string, from?: FrequentItem) => void
  /** A short line above the field, e.g. "חלב כבר ברשימה". */
  notice?: ReactNode
}

/**
 * The add field, pinned above the bottom navigation where a thumb reaches it.
 * Suggestions from the purchase history show while the field is in use.
 * A spacer of the bar's height keeps the end of the list clear of it.
 */
export function AddItemBar({ items, frequent, onAdd, notice }: AddItemBarProps) {
  const [text, setText] = useState('')
  const [active, setActive] = useState(false)
  const inputRef = useRef<HTMLInputElement>(null)
  const barRef = useRef<HTMLDivElement>(null)
  const [height, setHeight] = useState(0)

  useLayoutEffect(() => {
    const bar = barRef.current
    if (!bar) return
    const measure = () => setHeight(bar.offsetHeight)
    measure()
    if (typeof ResizeObserver === 'undefined') return
    const observer = new ResizeObserver(measure)
    observer.observe(bar)
    return () => observer.disconnect()
  }, [])

  const onList = useMemo(
    () => new Set(items.filter((i) => !i.checked).map((i) => i.name.trim().toLowerCase())),
    [items],
  )

  // While typing: matching items from history. Otherwise: frequent items
  // that are not on the list yet.
  const suggestions = useMemo(() => {
    const query = parseItemInput(text).name.toLowerCase()
    const pool = frequent.filter((f) => !onList.has(f.normalized_name))
    if (!query) return pool.slice(0, 12)
    return pool.filter((f) => f.normalized_name.includes(query)).slice(0, 8)
  }, [text, frequent, onList])

  function submit(e: FormEvent) {
    e.preventDefault()
    if (!text.trim()) return
    onAdd(text)
    setText('')
    inputRef.current?.focus()
  }

  // Suggestions stay while focus moves between the field and the chips.
  const onBlur = (e: FocusEvent<HTMLDivElement>) => {
    if (!e.currentTarget.contains(e.relatedTarget as Node | null)) setActive(false)
  }

  const showSuggestions = (active || text.trim() !== '') && suggestions.length > 0

  return (
    <>
      <div aria-hidden style={{ height }} />
      <div className="fixed inset-x-0 bottom-(--float-bottom) z-(--z-fab) px-4">
        <div
          ref={barRef}
          onFocus={() => setActive(true)}
          onBlur={onBlur}
          className="mx-auto max-w-lg space-y-2 rounded-card border border-line bg-surface p-2 shadow-raised"
        >
          {notice && (
            <p role="status" className="px-2 pt-1 text-sm text-ink-2">
              {notice}
            </p>
          )}
          {showSuggestions && (
            <div
              className="-mx-2 flex gap-2 overflow-x-auto px-2 py-1 [scrollbar-width:none]"
              aria-label="הצעות מהקניות הקודמות"
              role="group"
            >
              {suggestions.map((s) => (
                <Chip
                  key={s.normalized_name}
                  // Keeps the keyboard up: the field does not lose focus to the chip.
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={() => {
                    const { quantity } = parseItemInput(text)
                    onAdd(quantity > 1 ? `${quantity} ${s.name}` : s.name, s)
                    setText('')
                  }}
                >
                  <EmojiIcon emoji={getCategory(s.category).emoji} size={16} className="text-ink-3" />
                  {s.name}
                </Chip>
              ))}
            </div>
          )}
          <form onSubmit={submit} className="flex gap-2">
            <Input
              ref={inputRef}
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="מה צריך? למשל: 2 חלב"
              enterKeyHint="done"
              aria-label="פריט חדש"
              className="h-12 min-w-0 flex-1"
            />
            <Button type="submit" size="icon" className="size-12" aria-label="הוספה" disabled={!text.trim()}>
              <Plus size={22} aria-hidden />
            </Button>
          </form>
        </div>
      </div>
    </>
  )
}
