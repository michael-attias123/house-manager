import { useId, useMemo, useState } from 'react'
import { ChevronDown, CircleCheck, Link2, ShoppingBasket, Store as StoreIcon } from 'lucide-react'
import type { ListItem, MatchCandidate, Store } from '@/lib/db-types'
import { formatILS } from '@/lib/money'
import { cn } from '@/lib/cn'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { Card } from '@/components/ui/Card'
import { EmptyState, ErrorBox, Loading } from '@/components/ui/Feedback'
import { ListGroup, ListRow } from '@/components/ui/ListGroup'
import { Notice } from '@/components/ui/Notice'
import { Nums } from '@/components/ui/Nums'
import { focusRingInset } from '@/components/ui/tones'
import { useDefaultList, useListItems } from '@/features/shopping/hooks'
import { ProductPickerSheet } from './components/ProductPickerSheet'
import { useChains, useLastIngest, useLinkItem, useMatchCandidates, useStores } from './hooks'
import { compareBaskets, type BasketLine, type ChainBasket } from './lib/basket'
import { buildRequest, resolveItem, type BasketItem, type ItemResolution } from './lib/match'
import { formatPack } from './lib/normalize'

const toBasketItem = (i: ListItem): BasketItem => ({
  id: i.id,
  name: i.name,
  quantity: i.quantity,
  unit: i.unit,
  barcode: i.barcode,
})

export function PricesPage() {
  const list = useDefaultList()
  const items = useListItems(list.data?.id)
  const stores = useStores()
  const chains = useChains()
  const lastIngest = useLastIngest()
  const open = useMemo(() => (items.data ?? []).filter((i) => !i.checked).map(toBasketItem), [items.data])
  const requests = useMemo(() => open.map(buildRequest), [open])
  const candidates = useMatchCandidates(requests)
  const linkItem = useLinkItem(list.data?.id ?? '')
  const [expanded, setExpanded] = useState<string | null>(null)
  const [picking, setPicking] = useState<ItemResolution | null>(null)

  const chainName = useMemo(() => new Map((chains.data ?? []).map((c) => [c.id, c.name])), [chains.data])
  const resolutions = useMemo(() => {
    const byItem = new Map<string, MatchCandidate[]>()
    for (const c of candidates.data ?? []) byItem.set(c.item_id, [...(byItem.get(c.item_id) ?? []), c])
    return open.map((item) => resolveItem(item, byItem.get(item.id) ?? []))
  }, [open, candidates.data])
  const comparison = useMemo(() => compareBaskets(resolutions, stores.data ?? []), [resolutions, stores.data])

  if (list.isPending || items.isPending || stores.isPending) return <Loading />
  if (stores.error) return <ErrorBox error={stores.error} />

  if ((stores.data ?? []).length === 0) {
    return (
      <EmptyState icon={StoreIcon} title="עוד אין נתוני מחירים">
        המחירים נטענים פעם ביום מקובצי שקיפות המחירים של הרשתות (GitHub Actions). אחרי ההרצה הראשונה
        הסניפים בבאר שבע יופיעו כאן. ההוראות ב-docs/setup.md.
      </EmptyState>
    )
  }
  if (open.length === 0) {
    return (
      <EmptyState icon={ShoppingBasket} title="הרשימה ריקה">
        מוסיפים פריטים לרשימת הקניות, ופה רואים איפה הסל הכי זול.
      </EmptyState>
    )
  }

  const best = comparison.chains[0]
  const total = comparison.compared.length
  const updated = lastIngest.data?.finished_at
    ? new Date(lastIngest.data.finished_at).toLocaleString('he-IL', { dateStyle: 'short', timeStyle: 'short' })
    : null

  return (
    <div className="space-y-4 pb-4">
      {candidates.isPending ? (
        <Loading />
      ) : candidates.error ? (
        <ErrorBox error={candidates.error} />
      ) : best ? (
        <Card className="space-y-1">
          <p className="text-ink">
            הסל הכי זול עכשיו ב
            <span className="font-semibold">{chainName.get(best.chainId) ?? best.chainId}</span>,{' '}
            {best.best.store.name}:{' '}
            <span className="num font-semibold">{formatILS(best.best.total)}</span>
          </p>
          {comparison.maxSavings > 0 && (
            <p className="text-sm text-ink-2">
              חיסכון של עד <span className="num font-medium text-positive">{formatILS(comparison.maxSavings)}</span>{' '}
              לעומת הרשת היקרה ביותר.
            </p>
          )}
        </Card>
      ) : null}

      {comparison.chains.length > 0 && (
        <ListGroup title="לפי רשת" count={comparison.chains.length}>
          {comparison.chains.map((chain, index) => (
            <ChainRow
              key={chain.chainId}
              chain={chain}
              cheapest={index === 0}
              name={chainName.get(chain.chainId) ?? chain.chainId}
              itemCount={total}
              expanded={expanded === chain.chainId}
              onToggle={() => setExpanded(expanded === chain.chainId ? null : chain.chainId)}
            />
          ))}
        </ListGroup>
      )}

      {comparison.notFound.length > 0 && (
        <Notice title="לא נמצאו באף סניף, ולכן לא בסכום">
          {comparison.notFound.map((i) => i.name).join(', ')}
        </Notice>
      )}

      <ListGroup
        title="מה הושווה"
        count={resolutions.length}
        footer="בכל סניף נבחר המוצר הזול מאותו סוג וגודל. פריט שמקושר למוצר מסוים מושווה בדיוק לפיו."
      >
        {resolutions.map((r) => (
          <ListRow
            key={r.item.id}
            title={r.item.name}
            meta={describe(r, best?.best.store)}
            trailingControl={
              <Button
                variant={r.item.barcode ? 'ghost' : 'secondary'}
                size="sm"
                onClick={() => setPicking(r)}
                aria-label={`${r.item.barcode ? 'המוצר המקושר' : 'בחירת מוצר'} ל${r.item.name}`}
              >
                <Link2 size={14} aria-hidden />
                {r.item.barcode ? 'מקושר' : 'לא נכון?'}
              </Button>
            }
          />
        ))}
      </ListGroup>

      <p className="text-center text-xs text-ink-2">
        מחירי מדף, בלי מבצעים
        {updated && (
          <>
            {' '}
            · עודכנו <Nums text={updated} />
          </>
        )}
      </p>

      {picking && (
        <ProductPickerSheet
          itemName={picking.item.name}
          currentBarcode={picking.item.barcode}
          preferredPack={picking.target}
          onPick={(barcode) => linkItem.mutate({ item: picking.item, barcode })}
          onClose={() => setPicking(null)}
        />
      )}
    </div>
  )
}

/** "12 יח' · הזול מסוגו: ביצים אריזון 12 גדול" */
function describe(r: ItemResolution, store: Store | undefined): string {
  if (r.byStore.size === 0) return 'לא נמצא באף סניף'
  const sample = (store && r.byStore.get(store.id)) ?? r.byStore.values().next().value!
  const size = formatPack(r.target, r.weighted)
  const how = r.item.barcode ? 'המוצר שקושר' : 'הזול מסוגו'
  return [size, `${how}: ${sample.productName}`].filter(Boolean).join(' · ')
}

/**
 * A chain's basket as a row of the comparison; it opens in place to show the
 * lines and the other branches. Built like ListRow, with aria-expanded.
 */
function ChainRow({
  chain,
  cheapest,
  name,
  itemCount,
  expanded,
  onToggle,
}: {
  chain: ChainBasket
  cheapest: boolean
  name: string
  itemCount: number
  expanded: boolean
  onToggle: () => void
}) {
  const { best, branches } = chain
  const panelId = useId()
  return (
    <li>
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={expanded}
        aria-controls={panelId}
        className={cn(
          'flex min-h-14 w-full items-center gap-3 py-2.5 ps-4 pe-3 text-start',
          'transition-colors duration-(--dur-fast) hover:bg-surface-2/60 active:bg-surface-2',
          focusRingInset,
        )}
      >
        <span className="min-w-0 flex-1">
          <span className="flex items-center gap-2">
            <span className="truncate font-medium text-ink">{name}</span>
            {cheapest && (
              <Badge tone="positive" icon={CircleCheck}>
                הכי זול
              </Badge>
            )}
          </span>{' '}
          <span className="block truncate text-sm text-ink-2">
            {best.store.name}
            {branches.length > 1 && (
              <>
                {' '}
                ·{' '}
                {branches.length === 2 ? (
                  'ועוד סניף אחד'
                ) : (
                  <>
                    ועוד <span className="num">{branches.length - 1}</span> סניפים
                  </>
                )}
              </>
            )}
          </span>
          {best.found < itemCount && (
            <>
              {' '}
              <span className="block text-sm text-ink-2">
                נמצאו <span className="num">{best.found}</span> מתוך{' '}
                <span className="num">{itemCount}</span>
              </span>
            </>
          )}
        </span>{' '}
        <span className="shrink-0 text-end">
          <span className="num block font-semibold text-ink">{formatILS(best.total)}</span>
          {chain.extra > 0 && (
            <span className="block text-sm text-ink-2">
              עוד <span className="num">{formatILS(chain.extra)}</span>
            </span>
          )}
        </span>
        <ChevronDown
          size={18}
          aria-hidden
          className={cn(
            'shrink-0 text-ink-3 transition-transform duration-(--dur-base) ease-out-soft',
            expanded && 'rotate-180',
          )}
        />
      </button>
      {expanded && (
        <div id={panelId} className="space-y-3 border-t border-line bg-surface-2/50 px-4 py-3 text-sm">
          <ul className="space-y-2">
            {best.lines.map((line) => (
              <Line key={line.item.id} line={line} />
            ))}
          </ul>
          <p className="flex justify-between gap-2 border-t border-line pt-2 font-medium text-ink">
            <span>סה"כ ב{best.store.name}</span>
            <span className="num">{formatILS(best.total)}</span>
          </p>
          {branches.length > 1 && (
            <div className="space-y-1">
              <h3 className="text-sm font-medium text-ink-2">סניפים נוספים</h3>
              <ul className="space-y-1 text-ink-2">
                {branches.slice(1).map((b) => (
                  <li key={b.store.id} className="flex gap-2">
                    <span className="min-w-0 flex-1 truncate">{b.store.name}</span>
                    <span className="num">{formatILS(b.total)}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>
      )}
    </li>
  )
}

function Line({ line }: { line: BasketLine }) {
  const { match, item } = line
  if (!match) {
    return (
      <li className="flex gap-2 text-ink-2">
        <span className="min-w-0 flex-1">
          <span className="block truncate">{item.name}</span>
          <span className="block text-xs">לא נמכר כאן, לפי המחיר החציוני בסניפים האחרים</span>
        </span>
        <span className="num">≈ {formatILS(line.lineTotal)}</span>
      </li>
    )
  }
  // Numbers isolated one by one: the text around them stays right-to-left.
  const detail = match.weighted ? (
    <>
      <span className="num">{match.multiplier}</span> ק"ג × <span className="num">{formatILS(match.price)}</span>
    </>
  ) : match.multiplier !== 1 ? (
    <>
      <span className="num">{match.multiplier}</span> × <span className="num">{formatILS(match.price)}</span>
    </>
  ) : (
    formatPack(match.pack)
  )
  return (
    <li className="flex gap-2">
      <span className="min-w-0 flex-1">
        <span className="block truncate text-ink">
          {match.kind === 'similar' && '≈ '}
          {match.productName}
        </span>
        <span className="block text-xs text-ink-2">
          {item.name}
          {detail && <> · {detail}</>}
        </span>
      </span>
      <span className="num text-ink-2">{formatILS(line.lineTotal)}</span>
    </li>
  )
}
