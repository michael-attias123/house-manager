import { render, screen } from '@testing-library/react'
import { Clock, Receipt, Star } from 'lucide-react'
import { Badge } from './Badge'
import { EmptyState, ErrorBox } from './Feedback'
import { IconTile } from './IconTile'
import { Notice, type NoticeTone } from './Notice'
import type { Tone } from './tones'

const TONES: Tone[] = ['neutral', 'accent', 'positive', 'negative', 'warning', 'info']

describe('Badge', () => {
  it.each(TONES)('renders the %s tone with its tokens', (tone) => {
    render(<Badge tone={tone}>בעוד 3 ימים</Badge>)
    const badge = screen.getByText('בעוד 3 ימים')
    const tint = tone === 'neutral' ? 'bg-surface-2' : `bg-${tone}-soft`
    expect(badge).toHaveClass(tint)
  })

  it('defaults to neutral, small, and shows an optional icon', () => {
    const { container } = render(
      <Badge icon={Clock} size="md">
        ממתין
      </Badge>,
    )
    const badge = screen.getByText('ממתין')
    expect(badge).toHaveClass('bg-surface-2', 'text-ink-2', 'text-sm')
    expect(container.querySelector('svg[aria-hidden="true"]')).not.toBeNull()
  })
})

describe('Notice', () => {
  const NOTICE_TONES: NoticeTone[] = ['info', 'warning', 'negative', 'positive']

  it.each(NOTICE_TONES)('renders the %s tone as a tint with a default icon', (tone) => {
    const { container } = render(
      <Notice tone={tone} title="כפילות?">
        נראה כמו מקום שכבר מופיע.
      </Notice>,
    )
    const box = container.firstElementChild as HTMLElement
    expect(box).toHaveClass(`bg-${tone}-soft`, 'rounded-card')
    expect(box.querySelector(`svg.text-${tone}`)).not.toBeNull()
    expect(screen.getByText('כפילות?')).toBeInTheDocument()
    expect(screen.getByText('נראה כמו מקום שכבר מופיע.')).toBeInTheDocument()
  })

  it('can drop the icon and carries an action', () => {
    const { container } = render(
      <Notice icon={false} action={<button type="button">הוספה</button>}>
        הרשימה ריקה.
      </Notice>,
    )
    expect(container.querySelector('svg')).toBeNull()
    expect(screen.getByRole('button', { name: 'הוספה' })).toBeInTheDocument()
  })

  it('ErrorBox is a negative alert with the error message', () => {
    render(<ErrorBox error={new Error('אין חיבור')} />)
    const alert = screen.getByRole('alert')
    expect(alert).toHaveTextContent('אין חיבור')
    expect(alert).toHaveClass('bg-negative-soft')
  })
})

describe('IconTile', () => {
  it('is decorative unless labelled', () => {
    const { container, rerender } = render(<IconTile icon={Receipt} tone="accent" />)
    const tile = container.firstElementChild as HTMLElement
    expect(tile).toHaveAttribute('aria-hidden', 'true')
    expect(tile).toHaveClass('h-10', 'w-10', 'bg-accent-soft')
    rerender(<IconTile icon={Star} size="sm" label="במועדפים" />)
    expect(screen.getByRole('img', { name: 'במועדפים' })).toHaveClass('h-8', 'w-8')
  })
})

describe('EmptyState', () => {
  it('shows a lucide icon in a soft circle', () => {
    const { container } = render(
      <EmptyState
        icon={Receipt}
        title="עוד אין הוצאות"
        action={<button type="button">הוצאה חדשה</button>}
      >
        כל הוצאה משותפת נכנסת לכאן.
      </EmptyState>,
    )
    expect(container.querySelector('.rounded-full svg')).not.toBeNull()
    expect(screen.getByText('עוד אין הוצאות')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'הוצאה חדשה' })).toBeInTheDocument()
  })

  it('still renders a string icon from older callers, without the old text-4xl', () => {
    const { container } = render(<EmptyState icon="🧾" title="עוד אין הוצאות" />)
    expect(screen.getByText('🧾')).toBeInTheDocument()
    expect(container.querySelector('.text-4xl')).toBeNull()
  })
})
