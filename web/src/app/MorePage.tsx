import { IconTile } from '@/components/ui/IconTile'
import { ListGroup, ListRow } from '@/components/ui/ListGroup'
import { moreFeatures } from './features'

export function MorePage() {
  return (
    <ListGroup aria-label="עוד" className="mt-2">
      {moreFeatures().map((f) => (
        <ListRow key={f.id} to={f.path} leading={<IconTile icon={f.icon} tone="accent" />} title={f.title} />
      ))}
    </ListGroup>
  )
}
