import { useState } from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import { Segmented } from './Segmented'

type View = 'today' | 'week' | 'all'

const options: { value: View; label: string }[] = [
  { value: 'today', label: 'היום' },
  { value: 'week', label: 'השבוע' },
  { value: 'all', label: 'הכל' },
]

function Harness({ dir, role }: { dir: 'rtl' | 'ltr'; role?: 'tablist' | 'radiogroup' }) {
  const [view, setView] = useState<View>('today')
  return (
    <div dir={dir}>
      <Segmented value={view} onChange={setView} options={options} role={role} aria-label="תצוגה" />
    </div>
  )
}

describe('Segmented', () => {
  it('is one Tab stop: only the selected option is tabbable', () => {
    render(<Harness dir="rtl" />)
    expect(screen.getByRole('tablist', { name: 'תצוגה' })).toBeInTheDocument()
    expect(screen.getByRole('tab', { name: 'היום' })).toHaveAttribute('tabindex', '0')
    expect(screen.getByRole('tab', { name: 'השבוע' })).toHaveAttribute('tabindex', '-1')
    expect(screen.getByRole('tab', { name: 'הכל' })).toHaveAttribute('tabindex', '-1')
  })

  it('moves with the arrow keys the RTL way, wrapping at the ends', () => {
    render(<Harness dir="rtl" />)
    const today = screen.getByRole('tab', { name: 'היום' })
    const week = screen.getByRole('tab', { name: 'השבוע' })
    const all = screen.getByRole('tab', { name: 'הכל' })
    today.focus()

    // In RTL the next option is to the left.
    fireEvent.keyDown(today, { key: 'ArrowLeft' })
    expect(week).toHaveAttribute('aria-selected', 'true')
    expect(week).toHaveFocus()
    expect(week).toHaveAttribute('tabindex', '0')
    expect(today).toHaveAttribute('tabindex', '-1')

    fireEvent.keyDown(week, { key: 'ArrowRight' })
    expect(today).toHaveAttribute('aria-selected', 'true')
    expect(today).toHaveFocus()

    fireEvent.keyDown(today, { key: 'ArrowRight' })
    expect(all).toHaveAttribute('aria-selected', 'true')

    fireEvent.keyDown(all, { key: 'Home' })
    expect(today).toHaveAttribute('aria-selected', 'true')
    fireEvent.keyDown(today, { key: 'End' })
    expect(all).toHaveAttribute('aria-selected', 'true')
  })

  it('uses the LTR direction outside RTL', () => {
    render(<Harness dir="ltr" />)
    const today = screen.getByRole('tab', { name: 'היום' })
    today.focus()
    fireEvent.keyDown(today, { key: 'ArrowRight' })
    expect(screen.getByRole('tab', { name: 'השבוע' })).toHaveAttribute('aria-selected', 'true')
  })

  it('can be a radio group for a form choice', () => {
    render(<Harness dir="rtl" role="radiogroup" />)
    const today = screen.getByRole('radio', { name: 'היום' })
    expect(today).toBeChecked()
    today.focus()
    fireEvent.keyDown(today, { key: 'ArrowDown' })
    expect(screen.getByRole('radio', { name: 'השבוע' })).toBeChecked()
  })

  it('selects on click', () => {
    render(<Harness dir="rtl" />)
    fireEvent.click(screen.getByRole('tab', { name: 'הכל' }))
    expect(screen.getByRole('tab', { name: 'הכל' })).toHaveAttribute('aria-selected', 'true')
  })
})
