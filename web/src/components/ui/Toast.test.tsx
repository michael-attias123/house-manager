import { act, fireEvent, render, screen } from '@testing-library/react'
import { ToastProvider, useToast, type ToastOptions } from './Toast'

function Trigger({ message, options }: { message: string; options?: ToastOptions }) {
  const { toast } = useToast()
  return (
    <button type="button" onClick={() => toast(message, options)}>
      הצגה
    </button>
  )
}

function renderWith(message: string, options?: ToastOptions) {
  render(
    <ToastProvider>
      <Trigger message={message} options={options} />
    </ToastProvider>,
  )
  return screen.getByRole('button', { name: 'הצגה' })
}

describe('Toast', () => {
  beforeEach(() => {
    vi.useFakeTimers()
  })
  afterEach(() => {
    vi.useRealTimers()
  })

  it('has one polite live region before anything is shown', () => {
    renderWith('נשמר')
    const region = screen.getByRole('status')
    expect(region).toHaveAttribute('aria-live', 'polite')
    expect(region).toBeEmptyDOMElement()
  })

  it('shows a message and dismisses it after about four seconds', () => {
    const show = renderWith('ההוצאה נשמרה', { tone: 'positive' })
    fireEvent.click(show)
    expect(screen.getByRole('status')).toHaveTextContent('ההוצאה נשמרה')

    act(() => {
      vi.advanceTimersByTime(3900)
    })
    expect(screen.getByText('ההוצאה נשמרה')).toBeInTheDocument()

    // Time up: the exit plays, then the toast is removed.
    act(() => {
      vi.advanceTimersByTime(100)
    })
    act(() => {
      vi.advanceTimersByTime(500)
    })
    expect(screen.queryByText('ההוצאה נשמרה')).not.toBeInTheDocument()
  })

  it('runs the action and closes', () => {
    const undo = vi.fn()
    const show = renderWith('הפריט נמחק', { action: { label: 'ביטול', onClick: undo } })
    fireEvent.click(show)
    fireEvent.click(screen.getByRole('button', { name: 'ביטול' }))
    expect(undo).toHaveBeenCalledTimes(1)
    act(() => {
      vi.advanceTimersByTime(500)
    })
    expect(screen.queryByText('הפריט נמחק')).not.toBeInTheDocument()
  })

  it('waits while the action has focus', () => {
    const show = renderWith('הפריט נמחק', { action: { label: 'ביטול', onClick: () => {} } })
    fireEvent.click(show)
    act(() => {
      screen.getByRole('button', { name: 'ביטול' }).focus()
    })
    act(() => {
      vi.advanceTimersByTime(10_000)
    })
    expect(screen.getByText('הפריט נמחק')).toBeInTheDocument()
  })

  it('keeps at most three on screen', () => {
    render(
      <ToastProvider>
        <Trigger message="הודעה" />
      </ToastProvider>,
    )
    const show = screen.getByRole('button', { name: 'הצגה' })
    for (let i = 0; i < 5; i++) fireEvent.click(show)
    act(() => {
      vi.advanceTimersByTime(500)
    })
    expect(screen.getAllByText('הודעה')).toHaveLength(3)
  })

  it('needs the provider', () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    expect(() => render(<Trigger message="x" />)).toThrow(/ToastProvider/)
  })
})
