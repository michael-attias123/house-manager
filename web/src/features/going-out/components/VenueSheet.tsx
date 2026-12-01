import { useState, type ReactNode } from 'react'
import {
  AtSign,
  Check,
  Clock,
  EyeOff,
  Globe,
  MapPin,
  Navigation,
  Pencil,
  Phone,
  Plus,
  Star,
  Trash2,
  type LucideIcon,
} from 'lucide-react'
import type { VenueDeal } from '@/lib/db-types'
import { cn } from '@/lib/cn'
import { Badge } from '@/components/ui/Badge'
import { Button } from '@/components/ui/Button'
import { ConfirmButton } from '@/components/ui/ConfirmButton'
import { EmojiIcon } from '@/components/ui/EmojiIcon'
import { IconTile } from '@/components/ui/IconTile'
import { Notice } from '@/components/ui/Notice'
import { Nums } from '@/components/ui/Nums'
import { SectionHeader } from '@/components/ui/SectionHeader'
import { Sheet } from '@/components/ui/Sheet'
import { useConfirmDeal } from '../hooks'
import { todayHours, weekLines, type DayLine } from '../lib/hours'
import { dealKind, isPerk, venueKind } from '../lib/kinds'
import { sheetDeals, type DealView, type VenueItem } from '../lib/rank'
import { dealSchedule } from '../lib/format'
import { canConfirm, confirmedLabel, isStale } from '../lib/schedule'
import { instagramUrl, mapsUrl, wazeUrl, websiteUrl } from '../lib/search'
import { venuePoint } from '../lib/geo'
import { Distance, OpenLabel, openTone } from './Labels'

interface VenueSheetProps {
  item: VenueItem
  /** Every deal of this place that RLS lets the household see (less any on their way out). */
  deals: VenueDeal[]
  now: Date
  /** Shows the admin's edit, delete and hide (useIsAdmin; the server checks again). */
  admin: boolean
  onClose: () => void
  onAddDeal: () => void
  /** Stars or unstars the place (the page offers "בטל" after unstarring). */
  onToggleFavorite: () => void
  /** Admin only. */
  onEditDeal: (deal: VenueDeal) => void
  onDeleteDeal: (deal: VenueDeal) => void
  onEditVenue: () => void
  onHide: () => void
}

const linkClass =
  'rounded-control text-accent-ink underline-offset-4 outline-none hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus'

/**
 * A place's page: details, navigation and its deals. The household's own
 * suggestions show like the rest; their status and editing are in "ההצעות שלי".
 */
export function VenueSheet({
  item,
  deals,
  now,
  admin,
  onClose,
  onAddDeal,
  onToggleFavorite,
  onEditDeal,
  onDeleteDeal,
  onEditVenue,
  onHide,
}: VenueSheetProps) {
  const { venue } = item
  const kind = venueKind(venue.kind)
  const point = venuePoint(venue)
  const list = sheetDeals(deals, now)

  return (
    <Sheet
      open
      onClose={onClose}
      title={venue.name}
      footer={
        <Button className="w-full" onClick={onAddDeal}>
          <Plus size={18} />
          הוספת דיל למקום הזה
        </Button>
      }
    >
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p className="flex items-center gap-2 text-sm text-ink-2">
            <EmojiIcon emoji={kind.emoji} size={18} className="text-ink-3" />
            <span>
              {kind.label} · <Distance km={item.distanceKm} />
            </span>
          </p>
          <Button
            variant="secondary"
            aria-pressed={item.favorite}
            className={cn('text-sm', item.favorite && 'bg-accent-soft text-accent-ink')}
            onClick={onToggleFavorite}
          >
            <Star size={18} className={item.favorite ? 'fill-current' : undefined} />
            {item.favorite ? 'במועדפים' : 'הוספה למועדפים'}
          </Button>
        </div>

        {admin && (
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" size="sm" onClick={onEditVenue}>
              <Pencil size={14} />
              עריכת המקום
            </Button>
            <ConfirmButton
              variant="ghost"
              size="sm"
              confirmLabel="להסתיר מכולם?"
              onConfirm={onHide}
            >
              <EyeOff size={14} />
              הסתרת המקום
            </ConfirmButton>
          </div>
        )}

        <ul className="space-y-1 text-sm">
          <HoursRow hours={venue.opening_hours} item={item} now={now} />
          {venue.address && (
            <Detail icon={MapPin}>
              <Nums text={venue.address} />
            </Detail>
          )}
          {venue.phone && (
            <Detail icon={Phone}>
              <a href={`tel:${venue.phone.replace(/[^\d+]/g, '')}`} className={linkClass}>
                <span className="num">{venue.phone}</span>
              </a>
            </Detail>
          )}
          {venue.website && (
            <Detail icon={Globe}>
              <a
                href={websiteUrl(venue.website)}
                target="_blank"
                rel="noreferrer"
                className={linkClass}
              >
                אתר המקום
              </a>
            </Detail>
          )}
          {venue.instagram && (
            <Detail icon={AtSign}>
              <a
                href={instagramUrl(venue.instagram)}
                target="_blank"
                rel="noreferrer"
                className={linkClass}
              >
                Instagram
              </a>
            </Detail>
          )}
        </ul>

        {point && (
          <div className="flex gap-2">
            <NavLink href={wazeUrl(point)}>Waze</NavLink>
            <NavLink href={mapsUrl(point)}>מפות</NavLink>
          </div>
        )}

        <section aria-labelledby="venue-deals">
          <SectionHeader
            as="h3"
            headingId="venue-deals"
            title="דילים"
            count={list.length || undefined}
            className="pt-0"
          />
          {list.length === 0 ? (
            <p className="px-1 text-sm text-ink-2">עוד אין כאן דילים. אפשר להוסיף דיל שמכירים.</p>
          ) : (
            <ul className="divide-y divide-line overflow-hidden rounded-card border border-line">
              {list.map((view) => (
                <DealRow
                  key={view.deal.id}
                  view={view}
                  now={now}
                  admin={admin}
                  onEdit={() => onEditDeal(view.deal)}
                  onDelete={() => onDeleteDeal(view.deal)}
                />
              ))}
            </ul>
          )}
        </section>

        <p className="text-xs text-ink-2">
          {venue.source === 'osm' ? (
            <>
              פרטי המקום מ־
              <a
                href="https://www.openstreetmap.org/copyright"
                target="_blank"
                rel="noreferrer"
                className={linkClass}
              >
                OpenStreetMap
              </a>
              . הדילים נכתבים על ידי משתמשי האפליקציה.
            </>
          ) : venue.source === 'hever' ? (
            'פרטי המקום מרשימת המסעדות של חבר טעמים. הדילים נכתבים על ידי משתמשי האפליקציה.'
          ) : venue.source === 'visitbr7' ? (
            'פרטי המקום מאתר התיירות של באר שבע (visitbr7). הדילים נכתבים על ידי משתמשי האפליקציה.'
          ) : (
            'המקום והדילים נכתבים על ידי משתמשי האפליקציה.'
          )}
        </p>
      </div>
    </Sheet>
  )
}

/** One line of the details: a drawn icon and its text, 44px tall. */
function Detail({ icon: Icon, children }: { icon: LucideIcon; children: ReactNode }) {
  return (
    <li className="flex min-h-11 items-center gap-3">
      <Icon size={18} className="shrink-0 text-ink-3" aria-hidden />
      <span className="min-w-0 flex-1">{children}</span>
    </li>
  )
}

function NavLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      className="flex h-11 flex-1 items-center justify-center gap-2 rounded-control bg-surface-2 text-sm font-medium text-ink outline-none transition-colors duration-(--dur-fast) hover:bg-line focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-focus"
    >
      <Navigation size={16} className="text-ink-2" aria-hidden />
      {children}
    </a>
  )
}

function DayHours({ line }: { line: DayLine }) {
  return (
    <>
      {line.times && <span className="num">{line.times}</span>}
      {line.times && line.note && ' · '}
      {line.note}
    </>
  )
}

function HoursRow({ hours, item, now }: { hours: string | null; item: VenueItem; now: Date }) {
  const [expanded, setExpanded] = useState(false)
  const today = todayHours(hours, now)
  const week = weekLines(hours)
  return (
    <li>
      <div className="flex min-h-11 items-center gap-3">
        <Clock size={18} className="shrink-0 text-ink-3" aria-hidden />
        <span className="min-w-0 flex-1">
          <span className={openTone(item.open)}>
            <OpenLabel open={item.open} now={now} />
          </span>
          {today && (
            <span className="text-ink-2">
              {' · '}היום <DayHours line={today} />
            </span>
          )}
        </span>
        {hours && (
          <button
            type="button"
            className={cn(linkClass, 'min-h-11 shrink-0 px-1')}
            aria-expanded={expanded}
            onClick={() => setExpanded((e) => !e)}
          >
            {expanded ? 'הסתרה' : 'כל השעות'}
          </button>
        )}
      </div>
      {expanded && hours && (
        <div className="ms-7.5 space-y-1 rounded-control bg-surface-2 p-3 text-xs text-ink-2">
          {week && (
            <ul className="space-y-0.5">
              {week.map((line) => (
                <li key={line.day} className="flex gap-3">
                  <span className="w-5 font-medium">{line.day}</span>
                  <span>
                    <DayHours line={line} />
                  </span>
                </li>
              ))}
            </ul>
          )}
          <p dir="ltr" className="text-start font-mono break-all text-ink-2">
            {hours}
          </p>
        </div>
      )}
    </li>
  )
}

function DealRow({
  view,
  now,
  admin,
  onEdit,
  onDelete,
}: {
  view: DealView
  now: Date
  admin: boolean
  onEdit: () => void
  onDelete: () => void
}) {
  const { deal, window } = view
  const confirm = useConfirmDeal()
  const approved = deal.status === 'approved'
  const on = window.state === 'active'
  const kind = dealKind(deal.kind)

  return (
    <li className="space-y-2 p-3 text-sm">
      <div className="flex items-start gap-3">
        <IconTile size="sm" tone={on && !isPerk(deal) ? 'positive' : 'neutral'} label={kind.label}>
          <EmojiIcon emoji={kind.emoji} size={16} />
        </IconTile>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-medium text-ink">{deal.title}</span>
            {on && !isPerk(deal) && <Badge tone="positive">עכשיו</Badge>}
          </div>
          <p className="text-ink-2">
            <Nums text={dealSchedule(deal)} />
          </p>
          {deal.note && <p className="text-ink-2">{deal.note}</p>}
        </div>
      </div>

      {/* "עדיין בתוקף?" is for deals everyone sees. */}
      {approved && (
        <div className="flex flex-wrap items-center gap-2 ps-11 text-xs text-ink-2">
          <span>{confirmedLabel(deal, now)}</span>
          {canConfirm(deal, now) && (
            <Button variant="secondary" size="sm" onClick={() => confirm.mutate(deal.id)}>
              עדיין בתוקף? <Check size={14} />
            </Button>
          )}
        </div>
      )}
      {approved && isStale(deal, now) && (
        <Notice tone="warning" className="ms-11 p-2.5 text-xs">
          לא אומת מזמן, כדאי לבדוק לפני שיוצאים
        </Notice>
      )}
      {admin && (
        <div className="flex gap-2 ps-11">
          <Button variant="ghost" size="sm" onClick={onEdit}>
            <Pencil size={14} />
            עריכה
          </Button>
          <ConfirmButton variant="ghost" size="sm" confirmLabel="למחוק לכולם?" onConfirm={onDelete}>
            <Trash2 size={14} />
            מחיקה
          </ConfirmButton>
        </div>
      )}
      {confirm.error && <p className="ps-11 text-xs text-negative">{confirm.error.message}</p>}
    </li>
  )
}
