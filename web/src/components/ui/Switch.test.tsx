import { useState } from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import { Switch } from './Switch'

function Harness() {
  const [on, setOn] = useState(false)
  return (
    <Switch
      checked={on}
      onCheckedChange={setOn}
      label="תזכורות"
      description="יום לפני מועד החשבון"
    />
  )
}

describe('Switch', () => {
  it('is a switch named by its label and described by its second line', () => {
    render(<Harness />)
    const toggle = screen.getByRole('switch', { name: 'תזכורות' })
    expect(toggle).toHaveAttribute('aria-checked', 'false')
    expect(toggle).toHaveAccessibleDescription('יום לפני מועד החשבון')
  })

  it('toggles from the switch and from the label text', () => {
    render(<Harness />)
    const toggle = screen.getByRole('switch', { name: 'תזכורות' })
    fireEvent.click(toggle)
    expect(toggle).toHaveAttribute('aria-checked', 'true')
    fireEvent.click(screen.getByText('תזכורות'))
    expect(toggle).toHaveAttribute('aria-checked', 'false')
  })

  it('works without a visible label and ignores presses when disabled', () => {
    const onCheckedChange = vi.fn()
    render(<Switch checked aria-label="מצב כהה" disabled onCheckedChange={onCheckedChange} />)
    const toggle = screen.getByRole('switch', { name: 'מצב כהה' })
    expect(toggle).toHaveAttribute('aria-checked', 'true')
    fireEvent.click(toggle)
    expect(onCheckedChange).not.toHaveBeenCalled()
  })
})
