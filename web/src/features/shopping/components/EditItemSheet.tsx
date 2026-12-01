import { useState } from 'react'
import { Link2, Trash2 } from 'lucide-react'
import type { ListItem } from '@/lib/db-types'
import { Button } from '@/components/ui/Button'
import { Field, Input } from '@/components/ui/Field'
import { Sheet } from '@/components/ui/Sheet'
import type { ListItemPatch } from '../api'
import { CategoryPicker } from './CategoryPicker'

interface EditItemSheetProps {
  item: ListItem
  onClose: () => void
  onSave: (patch: ListItemPatch) => void
  /** Deletes the item; the page shows a toast that can bring it back. */
  onDelete: () => void
}

export function EditItemSheet({ item, onClose, onSave, onDelete }: EditItemSheetProps) {
  const [name, setName] = useState(item.name)
  const [quantity, setQuantity] = useState(String(item.quantity))
  const [unit, setUnit] = useState(item.unit ?? '')
  const [category, setCategory] = useState(item.category)
  const [note, setNote] = useState(item.note ?? '')
  const [barcode, setBarcode] = useState(item.barcode)

  function save() {
    const q = Number(quantity.replace(',', '.'))
    onSave({
      name: name.trim() || item.name,
      quantity: q > 0 ? q : 1,
      unit: unit.trim() || null,
      category,
      note: note.trim() || null,
      barcode,
    })
    onClose()
  }

  return (
    <Sheet
      open
      onClose={onClose}
      title="עריכת פריט"
      footer={
        <div className="flex gap-2">
          <Button className="flex-1" onClick={save}>
            שמירה
          </Button>
          <Button
            variant="ghost"
            className="text-negative enabled:hover:text-negative"
            onClick={() => {
              onDelete()
              onClose()
            }}
          >
            <Trash2 size={18} aria-hidden />
            מחיקה
          </Button>
        </div>
      }
    >
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault()
          save()
        }}
      >
        <Field label="שם">
          {(id) => <Input id={id} value={name} onChange={(e) => setName(e.target.value)} />}
        </Field>
        <div className="grid grid-cols-2 gap-3">
          <Field label="כמות">
            {(id) => (
              <Input
                id={id}
                inputMode="decimal"
                className="num text-start"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
              />
            )}
          </Field>
          <Field label="יחידה">
            {(id) => (
              <Input id={id} placeholder='ק"ג, חבילה' value={unit} onChange={(e) => setUnit(e.target.value)} />
            )}
          </Field>
        </div>
        <CategoryPicker value={category} onChange={setCategory} />
        <Field label="הערה">
          {(id) => (
            <Input id={id} placeholder="מותג, גודל" value={note} onChange={(e) => setNote(e.target.value)} />
          )}
        </Field>
        {barcode && (
          <div className="flex items-center gap-3 rounded-control bg-surface-2 py-1 ps-3 pe-1 text-sm">
            <Link2 size={16} className="shrink-0 text-ink-2" aria-hidden />
            <span className="min-w-0 flex-1 truncate text-ink">
              מקושר למוצר <span className="num">{barcode}</span>
            </span>
            <Button variant="ghost" size="sm" onClick={() => setBarcode(null)}>
              ביטול הקישור
            </Button>
          </div>
        )}
        {/* Enter in a field saves. */}
        <button type="submit" hidden />
      </form>
    </Sheet>
  )
}
