import { useEffect, useMemo, useState } from 'react'
import { ListChecks, RotateCcw, ShoppingBag, ShoppingBasket, Store } from 'lucide-react'
import type { ListItem } from '@/lib/db-types'
import { Button } from '@/components/ui/Button'
import { EmptyState, ErrorBox, Loading } from '@/components/ui/Feedback'
import { ListGroup } from '@/components/ui/ListGroup'
import { SectionAction } from '@/components/ui/SectionHeader'
import { useToast } from '@/components/ui/Toast'
import { AddItemBar } from './components/AddItemBar'
import { CompleteTripSheet } from './components/CompleteTripSheet'
import { EditItemSheet } from './components/EditItemSheet'
import { ItemRow } from './components/ItemRow'
import { SelectionBar } from './components/SelectionBar'
import { SHOPPING_CATEGORIES, getCategory, parseItemInput } from './lib/categories'
import { categoryKey } from './lib/classify'
import { UNDO_MS, withIds } from './lib/deferred'
import { findDuplicate } from './lib/duplicates'
import { learnedMap } from './lib/resolve'
import { useDeferredQueue } from './lib/useDeferredQueue'
import { deletedMessage, tripMessage, uncheckedMessage } from './lib/wording'
import {
  useAddItem,
  useDefaultList,
  useDeleteItems,
  useFinishTrip,
  useFrequentItems,
  useItemCategories,
  useListItems,
  useMoveItem,
  useRestoreItems,
  useToggleItem,
  useUncheckAll,
  useUpdateItem,
  type TripDraft,
} from './hooks'

export function ShoppingPage() {
  const list = useDefaultList()
  if (list.isPending) return <Loading />
  if (list.error) return <ErrorBox error={list.error} />
  return <ShoppingList listId={list.data.id} />
}

const UNDO = 'בטל'

function ShoppingList({ listId }: { listId: string }) {
  const { toast } = useToast()
  const items = useListItems(listId)
  const frequent = useFrequentItems()
  const addItem = useAddItem(listId)
  const toggleItem = useToggleItem(listId)
  const updateItem = useUpdateItem(listId)
  const deleteItems = useDeleteItems(listId)
  const restoreItems = useRestoreItems(listId)
  const uncheckAll = useUncheckAll(listId)
  const moveItem = useMoveItem(listId)
  const finishTrip = useFinishTrip(listId)
  // Loaded here so a new item can use what the household taught the list.
  const categories = useItemCategories()
  // A suggestion from the purchase history follows the department chosen
  // since, not the one it was bought under.
  const suggestions = useMemo(() => {
    const learned = learnedMap(categories.data)
    return (frequent.data ?? []).map((f) => ({ ...f, category: learned.get(categoryKey(f.name)) ?? f.category }))
  }, [frequent.data, categories.data])
  const [editing, setEditing] = useState<ListItem | null>(null)
  const [completing, setCompleting] = useState(false)
  // Selection mode (a long press on an item): null when not selecting.
  const [selected, setSelected] = useState<ReadonlySet<string> | null>(null)
  // "Already on the list": the item that was added again, for 3 seconds.
  const [repeated, setRepeated] = useState<ListItem | null>(null)

  // Deletes and finished trips wait a few seconds (UNDO_MS) before they are
  // written; meanwhile their items are hidden here, and "בטל" brings them back.
  const queue = useDeferredQueue()
  const [hidden, setHidden] = useState<ReadonlySet<string>>(() => new Set())
  const hide = (ids: string[]) => setHidden((h) => withIds(h, ids, true))
  const unhide = (ids: string[]) => setHidden((h) => withIds(h, ids, false))

  const visible = useMemo(
    () => (items.data ?? []).filter((i) => !hidden.has(i.id)),
    [items.data, hidden],
  )
  const { groups, checked } = useMemo(() => groupItems(visible), [visible])
  const openCount = groups.reduce((n, g) => n + g.items.length, 0)
  const allIds = useMemo(() => visible.map((i) => i.id), [visible])
  // Items the partner deleted meanwhile drop out of the selection.
  const selectedIds = selected ? allIds.filter((id) => selected.has(id)) : []
  const selecting = selected !== null

  useEffect(() => {
    if (!selecting) return
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setSelected(null)
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [selecting])

  useEffect(() => {
    if (!repeated) return
    document
      .querySelector(`[data-item-id="${repeated.id}"]`)
      ?.scrollIntoView({ block: 'center', behavior: 'smooth' })
    const timer = setTimeout(() => setRepeated(null), 3000)
    return () => clearTimeout(timer)
  }, [repeated])

  /** Adds or removes ids from the selection. */
  const select = (ids: string[]) =>
    setSelected((current) => {
      const next = new Set(current ?? [])
      const all = ids.length > 0 && ids.every((id) => next.has(id))
      for (const id of ids) {
        if (all) next.delete(id)
        else next.add(id)
      }
      return next
    })

  const add = (text: string, from?: { category: string; barcode: string | null }) => {
    const same = findDuplicate(visible, parseItemInput(text).name)
    if (same) {
      setRepeated(same)
      return
    }
    addItem.mutate({ id: crypto.randomUUID(), text, category: from?.category, barcode: from?.barcode })
  }

  /** Deletes after the undo window. A late "בטל" puts the rows back as they were. */
  const removeLater = (rows: ListItem[]) => {
    if (rows.length === 0) return
    const ids = rows.map((r) => r.id)
    hide(ids)
    const job = queue.schedule(() =>
      deleteItems.mutate(ids, {
        onError: () => toast('המחיקה לא נשמרה. הפריטים חזרו לרשימה.', { tone: 'negative' }),
        onSettled: () => unhide(ids),
      }),
    )
    toast(deletedMessage(rows.map((r) => r.name)), {
      duration: UNDO_MS,
      action: {
        label: UNDO,
        onClick: () => {
          if (queue.cancel(job)) unhide(ids)
          else restoreItems.mutate(rows)
        },
      },
    })
  }

  const uncheckAllWithUndo = () => {
    const before = checked
    uncheckAll.mutate()
    toast(uncheckedMessage(before.length), {
      action: { label: UNDO, onClick: () => restoreItems.mutate(before) },
    })
  }

  /** Writes the trip after the undo window; until then the cart's items are hidden. */
  const finishLater = (draft: TripDraft) => {
    const ids = checked.map((i) => i.id)
    hide(ids)
    const job = queue.schedule(() => {
      finishTrip(draft)
        .catch(() => toast('הקנייה לא נשמרה. הפריטים נשארו בעגלה.', { tone: 'negative' }))
        .finally(() => unhide(ids))
    })
    toast(tripMessage(ids.length, draft.addExpense && Boolean(draft.total)), {
      tone: 'positive',
      duration: UNDO_MS,
      action: {
        label: UNDO,
        onClick: () => {
          if (queue.cancel(job)) unhide(ids)
          else toast('הקנייה כבר נשמרה ואי אפשר לבטל אותה מכאן.')
        },
      },
    })
  }

  const rowProps = (item: ListItem) => ({
    item,
    onEdit: () => setEditing(item),
    onLongPress: () => select([item.id]),
    selecting,
    selected: selected?.has(item.id) ?? false,
    onSelect: () => select([item.id]),
    highlighted: repeated?.id === item.id,
  })

  const selectAllAction = (ids: string[], label: string) => (
    <SectionAction onClick={() => select(ids)} aria-label={label}>
      {ids.every((id) => selected?.has(id)) ? 'ניקוי' : 'בחירה'}
    </SectionAction>
  )

  if (items.isPending) return <Loading />

  const empty = openCount === 0 && checked.length === 0

  return (
    <div className="pb-2">
      {items.error && <ErrorBox error={items.error} className="mb-3" />}

      {empty ? (
        <EmptyState icon={ShoppingBasket} title="הרשימה ריקה">
          מוסיפים פריט בשורה שלמטה, והוא מופיע מיד גם אצל השני.
        </EmptyState>
      ) : (
        <div className="flex min-h-11 items-center gap-1">
          <p className="min-w-0 flex-1 text-sm text-ink-2">
            {openCount > 0 ? (
              <>
                <span className="num font-medium text-ink">{openCount}</span> לקנות
              </>
            ) : (
              'הכל בעגלה'
            )}
          </p>
          {!selecting && (
            <SectionAction icon={ListChecks} onClick={() => setSelected(new Set())}>
              בחירה
            </SectionAction>
          )}
          <SectionAction icon={Store} to="/prices" className="ms-2">
            איפה הכי זול?
          </SectionAction>
        </div>
      )}

      {groups.map((group) => (
        <ListGroup
          key={group.id}
          title={group.label}
          count={group.items.length}
          action={
            selecting
              ? selectAllAction(
                  group.items.map((i) => i.id),
                  `בחירת כל הפריטים ב${group.label}`,
                )
              : undefined
          }
          footer={
            group.id === 'other' && !selecting
              ? 'לא זיהינו את המחלקה. פותחים פריט ובוחרים מחלקה, והאפליקציה תזכור.'
              : undefined
          }
        >
          {group.items.map((item) => (
            <ItemRow
              key={item.id}
              {...rowProps(item)}
              onToggle={() => toggleItem.mutate({ id: item.id, checked: true })}
              onQuantity={(quantity) => updateItem.mutate({ id: item.id, patch: { quantity } })}
            />
          ))}
        </ListGroup>
      ))}

      {checked.length > 0 && (
        <>
          <ListGroup
            title="בעגלה"
            count={checked.length}
            className="mt-4"
            action={
              selecting ? (
                selectAllAction(
                  checked.map((i) => i.id),
                  'בחירת כל מה שבעגלה',
                )
              ) : (
                <SectionAction icon={RotateCcw} onClick={uncheckAllWithUndo}>
                  ביטול סימון
                </SectionAction>
              )
            }
          >
            {checked.map((item) => (
              <ItemRow
                key={item.id}
                {...rowProps(item)}
                onToggle={() => toggleItem.mutate({ id: item.id, checked: false })}
              />
            ))}
          </ListGroup>
          {!selecting && (
            <Button className="mt-3 w-full" size="lg" onClick={() => setCompleting(true)}>
              <ShoppingBag size={20} aria-hidden />
              סיום הקנייה
            </Button>
          )}
        </>
      )}

      {selecting ? (
        <>
          {/* Keeps the end of the list clear of the bar, like the add bar's spacer. */}
          <div aria-hidden className="h-16" />
          <SelectionBar
            count={selectedIds.length}
            total={allIds.length}
            onSelectAll={() => setSelected(new Set(allIds))}
            onDelete={() => {
              removeLater(visible.filter((i) => selected?.has(i.id)))
              setSelected(null)
            }}
            onCancel={() => setSelected(null)}
          />
        </>
      ) : (
        <AddItemBar
          items={visible}
          frequent={suggestions}
          onAdd={add}
          notice={
            repeated && (
              <>
                {repeated.name} כבר {repeated.checked ? 'בעגלה' : 'ברשימה'}
              </>
            )
          }
        />
      )}

      {editing && (
        <EditItemSheet
          item={editing}
          onClose={() => setEditing(null)}
          onSave={(patch) => {
            const { category, ...rest } = patch
            updateItem.mutate({ id: editing.id, patch: rest })
            // A new department moves the item's twins too and is remembered.
            if (category && category !== editing.category) {
              moveItem.mutate({ item: { ...editing, ...rest }, category })
            }
          }}
          onDelete={() => removeLater([editing])}
        />
      )}
      {completing && (
        <CompleteTripSheet
          checkedCount={checked.length}
          onClose={() => setCompleting(false)}
          onSubmit={finishLater}
        />
      )}
    </div>
  )
}

function groupItems(items: ListItem[]) {
  const open = items.filter((i) => !i.checked)
  const checked = items
    .filter((i) => i.checked)
    .sort((a, b) => (b.checked_at ?? '').localeCompare(a.checked_at ?? ''))
  const groups = SHOPPING_CATEGORIES.map((c) => ({
    ...getCategory(c.id),
    items: open.filter((i) => getCategory(i.category).id === c.id),
  })).filter((g) => g.items.length > 0)
  return { groups, checked }
}
