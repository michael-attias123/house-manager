import { useMemo, useState } from 'react'
import { Link2Off, Search } from 'lucide-react'
import { formatILS } from '@/lib/money'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Input } from '@/components/ui/Field'
import { EmptyState, ErrorBox, Spinner } from '@/components/ui/Feedback'
import { ListGroup, ListRow } from '@/components/ui/ListGroup'
import { Sheet } from '@/components/ui/Sheet'
import { useProductSearch } from '../hooks'
import { formatPack, packsMatch, type Pack } from '../lib/normalize'

interface ProductPickerSheetProps {
  itemName: string
  currentBarcode: string | null
  /** The size the comparison uses for this item: products of that size first. */
  preferredPack?: Pack | null
  onPick: (barcode: string | null) => void
  onClose: () => void
}

export function ProductPickerSheet({ itemName, currentBarcode, preferredPack, onPick, onClose }: ProductPickerSheetProps) {
  const [query, setQuery] = useState(itemName)
  const results = useProductSearch(query)
  const products = useMemo(() => {
    const rows = results.data ?? []
    if (!preferredPack) return rows
    const fits = (p: (typeof rows)[number]) =>
      p.pack_unit != null && p.pack_qty != null && packsMatch({ unit: p.pack_unit, qty: p.pack_qty }, preferredPack)
    return [...rows.filter(fits), ...rows.filter((p) => !fits(p))]
  }, [results.data, preferredPack])

  return (
    <Sheet open onClose={onClose} title={`איזה ${itemName}?`}>
      <div className="space-y-3">
        <p className="text-sm text-ink-2">
          בלי קישור, בכל סניף נבחר המוצר הזול מאותו סוג וגודל. קישור למוצר מסוים משווה בדיוק אותו
          (ובסניפים שאין בהם אותו, מוצר באותו גודל). הבחירה נשמרת לפעמים הבאות.
        </p>
        <div className="relative">
          <Search
            size={18}
            aria-hidden
            className="pointer-events-none absolute start-3 top-1/2 -translate-y-1/2 text-ink-3"
          />
          <Input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="שם מוצר או ברקוד"
            aria-label="חיפוש מוצר"
            className="h-12 ps-10"
          />
          {results.isFetching && (
            <Spinner className="pointer-events-none absolute end-3 top-1/2 -translate-y-1/2" />
          )}
        </div>
        {results.error && <ErrorBox error={results.error} />}
        {results.data?.length === 0 && <EmptyState icon={Search} tone="neutral" title="לא נמצאו מוצרים" />}
        {products.length > 0 && (
          <ListGroup aria-label="מוצרים">
            {products.map((p) => {
              const current = p.barcode === currentBarcode
              const pack = formatPack(
                p.pack_unit && p.pack_qty != null ? { unit: p.pack_unit, qty: p.pack_qty } : null,
                p.is_weighted,
              )
              return (
                <ListRow
                  key={p.barcode}
                  onClick={() => {
                    onPick(p.barcode)
                    onClose()
                  }}
                  title={<span className={current ? 'font-semibold' : undefined}>{p.name}</span>}
                  meta={
                    <>
                      {[pack, p.manufacturer].filter(Boolean).join(' · ')}
                      {(pack || p.manufacturer) && ' · '}
                      <span className="num">{p.store_count}</span> סניפים
                    </>
                  }
                  trailing={
                    <span className="flex flex-col items-end gap-1">
                      {p.min_price != null && (
                        <span className="num text-sm text-ink">
                          {p.min_price === p.max_price
                            ? formatILS(Number(p.min_price))
                            : `${formatILS(Number(p.min_price))}–${formatILS(Number(p.max_price))}`}
                        </span>
                      )}
                      {current && <Badge tone="accent">מקושר</Badge>}
                    </span>
                  }
                />
              )
            })}
          </ListGroup>
        )}
        {currentBarcode && (
          <Button
            variant="ghost"
            className="w-full"
            onClick={() => {
              onPick(null)
              onClose()
            }}
          >
            <Link2Off size={18} aria-hidden />
            ביטול הקישור (הזול מאותו סוג וגודל)
          </Button>
        )}
      </div>
    </Sheet>
  )
}
