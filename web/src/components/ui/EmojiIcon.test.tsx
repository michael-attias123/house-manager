import { render, screen } from '@testing-library/react'
import { EmojiIcon } from './EmojiIcon'

describe('EmojiIcon', () => {
  it('draws a mapped emoji as its icon, hidden from assistive tech', () => {
    const { container } = render(<EmojiIcon emoji="🏛️" size={24} />)
    const svg = container.querySelector('svg')
    expect(svg).toHaveClass('lucide-landmark')
    expect(svg).toHaveAttribute('aria-hidden', 'true')
    expect(svg).toHaveAttribute('width', '24')
    expect(container).not.toHaveTextContent('🏛')
  })

  it('names the icon when given a label', () => {
    render(<EmojiIcon emoji="🧺" label="כביסה" />)
    expect(screen.getByRole('img', { name: 'כביסה' })).toHaveClass('lucide-washing-machine')
  })

  it('shows an unknown emoji as text in the same box', () => {
    const { container } = render(<EmojiIcon emoji="🦄" size={20} />)
    expect(container.querySelector('svg')).toBeNull()
    const box = container.firstElementChild as HTMLElement
    expect(box.tagName).toBe('SPAN')
    expect(box).toHaveTextContent('🦄')
    expect(box).toHaveAttribute('aria-hidden', 'true')
    expect(box.style.width).toBe('20px')
    expect(box.style.height).toBe('20px')
  })

  it('keeps an unknown ZWJ sequence whole and shortens typed words', () => {
    const family = '\u{1F468}\u{200D}\u{1F469}\u{200D}\u{1F467}'
    const { container, rerender } = render(<EmojiIcon emoji={family} />)
    expect(container.firstElementChild?.textContent).toBe(family)
    rerender(<EmojiIcon emoji="חשמל" />)
    expect(container.firstElementChild?.textContent).toBe('ח')
  })

  it('renders nothing for an empty value', () => {
    for (const emoji of [null, undefined, '', '  ']) {
      const { container, unmount } = render(<EmojiIcon emoji={emoji} />)
      expect(container).toBeEmptyDOMElement()
      unmount()
    }
  })
})
