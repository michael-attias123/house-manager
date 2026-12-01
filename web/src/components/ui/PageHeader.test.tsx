import { fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import { PageHeader } from './PageHeader'

function App({ entries, back }: { entries: string[]; back: string | true }) {
  return (
    <MemoryRouter initialEntries={entries} initialIndex={entries.length - 1}>
      <Routes>
        <Route path="/" element={<p>דף הבית</p>} />
        <Route path="/settings" element={<p>הגדרות</p>} />
        <Route
          path="/settings/suggestions"
          element={<PageHeader title="ההצעות שלי" back={back} />}
        />
      </Routes>
    </MemoryRouter>
  )
}

describe('PageHeader', () => {
  it('renders the title as the page heading, with subtitle and actions', () => {
    render(
      <MemoryRouter>
        <PageHeader
          title="חשבונות"
          subtitle="קבועות לחודש"
          actions={<button type="button">הוספה</button>}
        />
      </MemoryRouter>,
    )
    expect(screen.getByRole('heading', { level: 1, name: 'חשבונות' })).toBeInTheDocument()
    expect(screen.getByText('קבועות לחודש')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'הוספה' })).toBeInTheDocument()
    expect(screen.queryByRole('link', { name: 'חזרה' })).toBeNull()
  })

  it('links back to a path', () => {
    render(<App entries={['/settings/suggestions']} back="/settings" />)
    const back = screen.getByRole('link', { name: 'חזרה' })
    expect(back).toHaveAttribute('href', '/settings')
    fireEvent.click(back)
    expect(screen.getByText('הגדרות')).toBeInTheDocument()
  })

  it('goes back in history with `true`', () => {
    render(<App entries={['/settings', '/settings/suggestions']} back />)
    fireEvent.click(screen.getByRole('button', { name: 'חזרה' }))
    expect(screen.getByText('הגדרות')).toBeInTheDocument()
  })

  it('goes home with `true` when there is no history', () => {
    render(<App entries={['/settings/suggestions']} back />)
    fireEvent.click(screen.getByRole('button', { name: 'חזרה' }))
    expect(screen.getByText('דף הבית')).toBeInTheDocument()
  })

  it('takes a custom back label', () => {
    render(
      <MemoryRouter>
        <PageHeader title="ניהול" back="/more" backLabel="חזרה לעוד" />
      </MemoryRouter>,
    )
    expect(screen.getByRole('link', { name: 'חזרה לעוד' })).toHaveAttribute('href', '/more')
  })
})
