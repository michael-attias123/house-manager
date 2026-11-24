import { useState } from 'react'
import { fireEvent, render, screen } from '@testing-library/react'
import { ICON_CHOICES, type IconChoice } from '@/lib/icons'
import { IconPicker } from './IconPicker'

const choices: IconChoice[] = ICON_CHOICES.bills.slice(0, 4) // 🧾 חשבון, 🏠 דיור, 🏛️ ארנונה, 💡 חשמל

function Controlled({
  initial,
  onChange,
}: {
  initial: string | null
  onChange?: (emoji: string) => void
}) {
  const [value, setValue] = useState(initial)
  return (
    <IconPicker
      aria-label="אייקון"
      choices={choices}
      value={value}
      onChange={(emoji) => {
        setValue(emoji)
        onChange?.(emoji)
      }}
    />
  )
}

const radio = (name: string) => screen.getByRole('radio', { name })

describe('IconPicker', () => {
  it('is a labelled radio group with the stored value checked', () => {
    render(<IconPicker aria-label="אייקון" choices={choices} value="🏛️" onChange={() => {}} />)
    expect(screen.getByRole('radiogroup', { name: 'אייקון' })).toBeInTheDocument()
    expect(screen.getAllByRole('radio')).toHaveLength(4)
    expect(radio('ארנונה')).toHaveAttribute('aria-checked', 'true')
    expect(radio('חשבון')).toHaveAttribute('aria-checked', 'false')
    // Roving focus: only the checked one is in the tab order.
    expect(radio('ארנונה')).toHaveAttribute('tabindex', '0')
    expect(radio('חשבון')).toHaveAttribute('tabindex', '-1')
  })

  it('matches a stored value written without the variation selector', () => {
    render(<IconPicker aria-label="אייקון" choices={choices} value="🏛" onChange={() => {}} />)
    expect(radio('ארנונה')).toHaveAttribute('aria-checked', 'true')
  })

  it('puts the first choice in the tab order when nothing is chosen', () => {
    render(<IconPicker aria-label="אייקון" choices={choices} value={null} onChange={() => {}} />)
    expect(radio('חשבון')).toHaveAttribute('tabindex', '0')
    expect(
      screen.getAllByRole('radio').every((r) => r.getAttribute('aria-checked') === 'false'),
    ).toBe(true)
  })

  it('stores the chosen emoji on click', () => {
    const onChange = vi.fn()
    render(<Controlled initial="🧾" onChange={onChange} />)
    fireEvent.click(radio('ארנונה'))
    expect(onChange).toHaveBeenLastCalledWith('🏛️')
    expect(radio('ארנונה')).toHaveAttribute('aria-checked', 'true')
    expect(radio('חשבון')).toHaveAttribute('aria-checked', 'false')
  })

  it('moves and selects with the arrow keys, right to left', () => {
    const onChange = vi.fn()
    render(
      <div dir="rtl">
        <Controlled initial="🧾" onChange={onChange} />
      </div>,
    )
    fireEvent.keyDown(radio('חשבון'), { key: 'ArrowLeft' })
    expect(onChange).toHaveBeenLastCalledWith('🏠')
    expect(radio('דיור')).toHaveFocus()
    expect(radio('דיור')).toHaveAttribute('aria-checked', 'true')

    fireEvent.keyDown(radio('דיור'), { key: 'ArrowRight' })
    expect(onChange).toHaveBeenLastCalledWith('🧾')
    expect(radio('חשבון')).toHaveFocus()

    // Wraps around, both ways.
    fireEvent.keyDown(radio('חשבון'), { key: 'ArrowRight' })
    expect(onChange).toHaveBeenLastCalledWith('💡')
    expect(radio('חשמל')).toHaveFocus()
    fireEvent.keyDown(radio('חשמל'), { key: 'ArrowDown' })
    expect(onChange).toHaveBeenLastCalledWith('🧾')
  })

  it('follows left to right too, and supports Home, End and up', () => {
    const onChange = vi.fn()
    render(
      <div dir="ltr">
        <Controlled initial="🧾" onChange={onChange} />
      </div>,
    )
    fireEvent.keyDown(radio('חשבון'), { key: 'ArrowRight' })
    expect(onChange).toHaveBeenLastCalledWith('🏠')
    fireEvent.keyDown(radio('דיור'), { key: 'End' })
    expect(onChange).toHaveBeenLastCalledWith('💡')
    expect(radio('חשמל')).toHaveFocus()
    fireEvent.keyDown(radio('חשמל'), { key: 'ArrowUp' })
    expect(onChange).toHaveBeenLastCalledWith('🏛️')
    fireEvent.keyDown(radio('ארנונה'), { key: 'Home' })
    expect(onChange).toHaveBeenLastCalledWith('🧾')
    expect(radio('חשבון')).toHaveFocus()
  })

  it('ignores other keys', () => {
    const onChange = vi.fn()
    render(<Controlled initial="🧾" onChange={onChange} />)
    fireEvent.keyDown(radio('חשבון'), { key: 'a' })
    expect(onChange).not.toHaveBeenCalled()
  })

  it('keeps a stored emoji that is not a choice as the first option', () => {
    const onChange = vi.fn()
    render(<Controlled initial="🦄" onChange={onChange} />)
    const radios = screen.getAllByRole('radio')
    expect(radios).toHaveLength(5)
    expect(radios[0]).toHaveAccessibleName('האייקון הנוכחי')
    expect(radios[0]).toHaveAttribute('aria-checked', 'true')
    expect(radios[0]).toHaveTextContent('🦄')

    fireEvent.click(radio('דיור'))
    expect(onChange).toHaveBeenLastCalledWith('🏠')
    // Still there to go back to.
    fireEvent.click(radio('האייקון הנוכחי'))
    expect(onChange).toHaveBeenLastCalledWith('🦄')
    expect(radio('האייקון הנוכחי')).toHaveAttribute('aria-checked', 'true')
  })
})
