import type { ReactNode } from 'react'
import { fireEvent, render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { Receipt } from 'lucide-react'
import { IconTile } from './IconTile'
import { ListGroup, ListRow } from './ListGroup'
import { SectionAction } from './SectionHeader'

function renderInRouter(ui: ReactNode) {
  return render(<MemoryRouter>{ui}</MemoryRouter>)
}

describe('ListRow', () => {
  it('is a link with `to`, named by its text, with a chevron', () => {
    const { container } = renderInRouter(
      <ListGroup>
        <ListRow to="/bills" leading={<IconTile icon={Receipt} />} title="חשבונות" meta="חודשי" />
      </ListGroup>,
    )
    const link = screen.getByRole('link', { name: /חשבונות/ })
    expect(link).toHaveAttribute('href', '/bills')
    expect(link).toHaveAccessibleName('חשבונות חודשי')
    expect(screen.queryByRole('button')).toBeNull()
    // The leading tile and the chevron are decorative.
    expect(container.querySelectorAll('svg[aria-hidden="true"]')).toHaveLength(2)
  })

  it('is a button with `onClick`, without a chevron unless asked', () => {
    const onClick = vi.fn()
    const { container } = renderInRouter(
      <ListGroup>
        <ListRow onClick={onClick} title="חשמל" trailing="₪300" />
      </ListGroup>,
    )
    const button = screen.getByRole('button', { name: 'חשמל ₪300' })
    expect(button).toHaveAttribute('type', 'button')
    fireEvent.click(button)
    expect(onClick).toHaveBeenCalledOnce()
    expect(screen.queryByRole('link')).toBeNull()
    expect(container.querySelector('svg')).toBeNull()
  })

  it('takes an explicit accessible name', () => {
    renderInRouter(
      <ListGroup>
        <ListRow onClick={() => {}} aria-label="עריכת חשמל" title="חשמל" chevron />
      </ListGroup>,
    )
    expect(screen.getByRole('button', { name: 'עריכת חשמל' })).toBeInTheDocument()
  })

  it('is static without `to` or `onClick`', () => {
    renderInRouter(
      <ListGroup aria-label="סניפים">
        <ListRow title="סניף מרכז" meta="פתוח" />
      </ListGroup>,
    )
    const list = screen.getByRole('list', { name: 'סניפים' })
    expect(within(list).getByRole('listitem')).toHaveTextContent('סניף מרכז פתוח')
    expect(screen.queryByRole('link')).toBeNull()
    expect(screen.queryByRole('button')).toBeNull()
  })

  it('keeps its controls outside the main tap target', () => {
    const onOpen = vi.fn()
    const onPay = vi.fn()
    renderInRouter(
      <ListGroup>
        <ListRow
          onClick={onOpen}
          title="ארנונה"
          trailingControl={
            <button type="button" onClick={onPay}>
              שולם
            </button>
          }
        />
      </ListGroup>,
    )
    const buttons = screen.getAllByRole('button')
    expect(buttons).toHaveLength(2)
    const open = screen.getByRole('button', { name: 'ארנונה' })
    const pay = screen.getByRole('button', { name: 'שולם' })
    expect(open).not.toContainElement(pay)
    fireEvent.click(pay)
    expect(onPay).toHaveBeenCalledOnce()
    expect(onOpen).not.toHaveBeenCalled()
  })
})

describe('ListGroup', () => {
  it('labels its list with the section title and shows count, action and footer', () => {
    renderInRouter(
      <ListGroup
        title="בעגלה"
        count={2}
        action={<SectionAction to="/prices">איפה הכי זול?</SectionAction>}
        footer="סה״כ"
      >
        <ListRow title="חלב" />
        <ListRow title="לחם" />
      </ListGroup>,
    )
    const heading = screen.getByRole('heading', { level: 2 })
    expect(heading).toHaveTextContent('בעגלה 2')
    const list = screen.getByRole('list', { name: 'בעגלה 2' })
    expect(within(list).getAllByRole('listitem')).toHaveLength(2)
    expect(screen.getByRole('link', { name: 'איפה הכי זול?' })).toHaveAttribute('href', '/prices')
    expect(screen.getByText('סה״כ')).toBeInTheDocument()
  })
})
