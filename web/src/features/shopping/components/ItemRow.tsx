import type { ListItem } from '@/lib/db-types'
import { cn } from '@/lib/cn'
import { Checkbox } from '@/components/ui/Checkbox'
import { EmojiIcon } from '@/components/ui/EmojiIcon'
import { IconTile } from '@/components/ui/IconTile'
import { MemberAvatar } from '@/components/ui/MemberAvatar'
import { focusRingInset } from '@/components/ui/tones'
import { useHousehold } from '@/features/household/HouseholdProvider'
import { getCategory } from '../lib/categories'
import { useLongPress } from '../lib/useLongPress'
import { QuantityStepper } from './QuantityStepper'

interface ItemRowProps {
  item: ListItem
  onToggle: () => void
  onEdit: () => void
  /** Shows the quantity as a stepper (open items). */
  onQuantity?: (quantity: number) => void
  /** Holding the row starts selecting items. */
  onLongPress: () => void
  /** Selection mode: the box and a tap select instead of checking off or editing. */
  selecting: boolean
  selected: boolean
  onSelect: () => void
  /** Briefly marks the row, e.g. when the same item was added again. */
  highlighted?: boolean
}

/**
 * One item of the list, in a ListGroup. Laid out like ListRow, built by hand
 * because the row's tap target also takes the long press that starts selecting.
 * The large box at the start checks the item off; the rest of the row edits it.
 */
export function ItemRow({
  item,
  onToggle,
  onEdit,
  onQuantity,
  onLongPress,
  selecting,
  selected,
  onSelect,
  highlighted,
}: ItemRowProps) {
  const { memberById, user } = useHousehold()
  const longPress = useLongPress(onLongPress)
  const addedBy = item.added_by && item.added_by !== user.id ? memberById(item.added_by) : undefined
  const checkedBy = item.checked ? memberById(item.checked_by) : undefined
  const who = checkedBy ?? addedBy
  const category = getCategory(item.category)
  const showQuantity = !onQuantity && item.quantity !== 1
  const meta = [item.note].filter(Boolean)

  return (
    <li
      data-item-id={item.id}
      className={cn(
        'transition-colors duration-(--dur-slow) ease-out-soft',
        (highlighted || (selecting && selected)) && 'bg-accent-soft',
      )}
    >
      <div className="flex min-h-14 items-stretch">
        <div className="flex shrink-0 items-center ps-1">
          <Checkbox
            checked={selecting ? selected : item.checked}
            onChange={selecting ? onSelect : onToggle}
            aria-label={selecting ? `בחירת ${item.name}` : item.name}
            // A large box with the whole row's height to aim at, for a thumb in a hurry.
            className="min-h-14 w-12 justify-center [&_input]:size-7 [&_svg]:size-5 [&>span]:size-7"
          />
        </div>
        <button
          type="button"
          // Kept while selecting too: it swallows the click that ends the long press.
          {...longPress}
          onClick={selecting ? onSelect : onEdit}
          className={cn(
            'flex min-w-0 flex-1 items-center gap-3 py-2.5 ps-1 text-start select-none [-webkit-touch-callout:none]',
            onQuantity && !selecting ? 'pe-1' : 'pe-4',
            'transition-colors duration-(--dur-fast) hover:bg-surface-2/60 active:bg-surface-2',
            focusRingInset,
          )}
        >
          <IconTile size="sm" tone={item.checked ? 'neutral' : 'accent'}>
            <EmojiIcon emoji={category.emoji} size={16} />
          </IconTile>
          <span className="min-w-0 flex-1">
            <span
              className={cn(
                'block truncate',
                item.checked ? 'text-ink-3 line-through decoration-ink-3/60' : 'text-ink',
              )}
            >
              {item.name}
              {showQuantity && (
                <>
                  {' '}
                  <span className="num text-sm text-ink-3 no-underline">
                    ×{item.quantity}
                    {item.unit ? ` ${item.unit}` : ''}
                  </span>
                </>
              )}
            </span>
            {meta.length > 0 && (
              <>
                {' '}
                <span className="block truncate text-sm text-ink-2">{meta.join(' · ')}</span>
              </>
            )}
            {!selecting && <span className="sr-only">, עריכה</span>}
          </span>
          {who && (
            <MemberAvatar member={who} size="sm" className={cn(!checkedBy && 'opacity-70')} />
          )}
        </button>
        {!selecting && onQuantity && (
          <div className="flex shrink-0 items-center pe-2">
            <QuantityStepper
              name={item.name}
              quantity={item.quantity}
              unit={item.unit}
              onChange={onQuantity}
            />
          </div>
        )}
      </div>
    </li>
  )
}
