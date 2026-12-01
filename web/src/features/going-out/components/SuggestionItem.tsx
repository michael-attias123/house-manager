import { Pencil, Trash2 } from 'lucide-react'
import { Button } from '@/components/ui/Button'
import { EmojiIcon } from '@/components/ui/EmojiIcon'
import { IconTile } from '@/components/ui/IconTile'
import { ListRow } from '@/components/ui/ListGroup'
import { Notice } from '@/components/ui/Notice'
import { Nums } from '@/components/ui/Nums'
import { dealSchedule, formatAgo } from '../lib/format'
import { dealKind, venueKind } from '../lib/kinds'
import { adminReply, canEdit, type MySuggestion } from '../lib/mine'

/**
 * One suggestion in "ההצעות שלי", a row of a ListGroup: what was sent, the admin's reply, and
 * (until approved) edit and delete. Deleting is undone from the page's toast.
 */
export function SuggestionItem({
  item,
  onEdit,
  onDelete,
}: {
  item: MySuggestion
  onEdit: () => void
  onDelete: () => void
}) {
  const { deal, venue } = item
  const reply = adminReply(item)
  const kind = deal ? dealKind(deal.kind) : venueKind(venue!.kind)

  return (
    <ListRow
      leading={
        <IconTile label={kind.label}>
          <EmojiIcon emoji={kind.emoji} />
        </IconTile>
      }
      title={<span className="font-medium">{deal ? deal.title : venue!.name}</span>}
      meta={
        deal ? (
          (venue?.name ?? 'מקום שכבר לא מופיע ברשימה')
        ) : (
          <>
            מקום חדש · {venueKind(venue!.kind).label}
            {venue!.address && (
              <>
                {' · '}
                <Nums text={venue!.address} />
              </>
            )}
          </>
        )
      }
    >
      <div className="space-y-2 ps-17 pe-4 pb-3 text-sm">
        {deal && (
          <div className="space-y-0.5 text-ink-2">
            <p>
              <Nums text={dealSchedule(deal)} />
            </p>
            {deal.note && <p>{deal.note}</p>}
          </div>
        )}
        <p className="text-xs text-ink-2">
          נשלח <Nums text={formatAgo(item.createdAt)} />
        </p>

        {reply && (
          <Notice
            tone={item.status === 'rejected' ? 'negative' : 'info'}
            icon={false}
            className="p-2.5"
          >
            {reply.label && <span className="font-medium">{reply.label}: </span>}
            {reply.text}
          </Notice>
        )}

        {canEdit(item) && (
          <div className="flex flex-wrap gap-2">
            <Button variant="secondary" size="sm" onClick={onEdit}>
              <Pencil size={14} />
              עריכה
            </Button>
            <Button variant="ghost" size="sm" onClick={onDelete}>
              <Trash2 size={14} />
              {deal ? 'מחיקה' : 'מחיקה עם הדילים שלו'}
            </Button>
          </div>
        )}
      </div>
    </ListRow>
  )
}
