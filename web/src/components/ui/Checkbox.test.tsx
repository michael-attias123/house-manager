import { useState } from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import { Checkbox } from './Checkbox'

function Harness({ indeterminate = false }: { indeterminate?: boolean }) {
  const [checked, setChecked] = useState(false)
  return (
    <Checkbox
      label="רק שלי"
      description="מטלות שמוטלות עליך"
      checked={checked}
      indeterminate={indeterminate}
      onChange={(e) => setChecked(e.target.checked)}
    />
  )
}

describe('Checkbox', () => {
  it('is a native checkbox named by its label and described by its second line', () => {
    render(<Harness />)
    const box = screen.getByRole('checkbox', { name: 'רק שלי' })
    expect(box).toHaveAccessibleDescription('מטלות שמוטלות עליך')
    expect(box).not.toBeChecked()
  })

  it('toggles from the box and from the label text', () => {
    render(<Harness />)
    const box = screen.getByRole('checkbox', { name: 'רק שלי' })
    fireEvent.click(box)
    expect(box).toBeChecked()
    fireEvent.click(screen.getByText('רק שלי'))
    expect(box).not.toBeChecked()
    fireEvent.click(screen.getByText('מטלות שמוטלות עליך'))
    expect(box).toBeChecked()
  })

  it('shows the mixed state', () => {
    const { rerender } = render(
      <Checkbox label="הכל" indeterminate onChange={() => {}} checked={false} />,
    )
    const box = screen.getByRole('checkbox', { name: 'הכל' })
    expect(box).toBePartiallyChecked()
    rerender(<Checkbox label="הכל" onChange={() => {}} checked />)
    expect(box).not.toBePartiallyChecked()
    expect(box).toBeChecked()
  })

  it('passes native props through and forwards its ref', () => {
    const ref = { current: null as HTMLInputElement | null }
    render(<Checkbox ref={ref} aria-label="פריט" disabled name="item" defaultChecked />)
    const box = screen.getByRole('checkbox', { name: 'פריט' })
    expect(box).toBeDisabled()
    expect(box).toBeChecked()
    expect(box).toHaveAttribute('name', 'item')
    expect(ref.current).toBe(box)
  })
})
