import { useState } from 'react'
import { act, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { Sheet } from './Sheet'

function Harness({ initialFocus }: { initialFocus?: 'first-input' }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        פתיחה
      </button>
      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        title="הוצאה חדשה"
        initialFocus={initialFocus}
        footer={<button type="button">שמירה</button>}
      >
        <input aria-label="סכום" />
        <input aria-label="תיאור" />
      </Sheet>
    </>
  )
}

/** The sheet the old way: mounted while open, removed on close. */
function ConditionalHarness() {
  const [open, setOpen] = useState(false)
  return (
    <>
      <button type="button" onClick={() => setOpen(true)}>
        פתיחה
      </button>
      {open && (
        <Sheet open onClose={() => setOpen(false)} title="מטלה">
          <p>תוכן</p>
        </Sheet>
      )}
    </>
  )
}

function openFrom(name: string) {
  const opener = screen.getByRole('button', { name })
  opener.focus()
  fireEvent.click(opener)
  return opener
}

describe('Sheet', () => {
  it('is a modal dialog named by its title', () => {
    render(<Harness />)
    openFrom('פתיחה')
    const dialog = screen.getByRole('dialog', { name: 'הוצאה חדשה' })
    expect(dialog).toHaveAttribute('aria-modal', 'true')
    expect(document.body.style.overflow).toBe('hidden')
  })

  it('focuses the dialog itself by default, and the first field when asked', () => {
    const { unmount } = render(<Harness />)
    openFrom('פתיחה')
    expect(screen.getByRole('dialog')).toHaveFocus()
    unmount()

    render(<Harness initialFocus="first-input" />)
    openFrom('פתיחה')
    expect(screen.getByRole('textbox', { name: 'סכום' })).toHaveFocus()
  })

  it('keeps Tab and Shift+Tab inside', () => {
    render(<Harness />)
    openFrom('פתיחה')
    const close = screen.getByRole('button', { name: 'סגירה' })
    const save = screen.getByRole('button', { name: 'שמירה' })

    // From the dialog itself, Shift+Tab wraps to the last control.
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Tab', shiftKey: true })
    expect(save).toHaveFocus()

    fireEvent.keyDown(save, { key: 'Tab' })
    expect(close).toHaveFocus()

    fireEvent.keyDown(close, { key: 'Tab', shiftKey: true })
    expect(save).toHaveFocus()

    // Focus moved outside is brought back.
    screen.getByRole('button', { name: 'פתיחה', hidden: true }).focus()
    expect(screen.getByRole('dialog')).toHaveFocus()
  })

  it('closes on Escape, returns focus to the opener and unmounts after the exit', async () => {
    render(<Harness />)
    const opener = openFrom('פתיחה')
    fireEvent.keyDown(screen.getByRole('dialog'), { key: 'Escape' })

    expect(opener).toHaveFocus()
    expect(document.body.style.overflow).toBe('')
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })

  it('closes from the close button and the scrim', async () => {
    render(<Harness />)
    openFrom('פתיחה')
    fireEvent.click(screen.getByRole('button', { name: 'סגירה' }))
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())

    openFrom('פתיחה')
    const scrim = document.querySelector('[data-sheet-part="scrim"]')!
    fireEvent.click(scrim)
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument())
  })

  it('unmounts on the transition end of the exit', () => {
    render(<Harness />)
    openFrom('פתיחה')
    const dialog = screen.getByRole('dialog')
    fireEvent.keyDown(dialog, { key: 'Escape' })
    expect(screen.getByRole('dialog')).toBeInTheDocument()
    act(() => {
      fireEvent.transitionEnd(dialog)
    })
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
  })

  it('returns focus when the caller unmounts it while open', () => {
    render(<ConditionalHarness />)
    const opener = openFrom('פתיחה')
    expect(screen.getByRole('dialog', { name: 'מטלה' })).toHaveFocus()
    fireEvent.keyDown(document.activeElement!, { key: 'Escape' })
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
    expect(opener).toHaveFocus()
  })

  it('answers Escape only in the newest of two open sheets', () => {
    const closeOuter = vi.fn()
    const closeInner = vi.fn()
    render(
      <>
        <Sheet open onClose={closeOuter} title="חיצוני">
          <p>א</p>
        </Sheet>
        <Sheet open onClose={closeInner} title="פנימי">
          <p>ב</p>
        </Sheet>
      </>,
    )
    fireEvent.keyDown(document.activeElement!, { key: 'Escape' })
    expect(closeInner).toHaveBeenCalledTimes(1)
    expect(closeOuter).not.toHaveBeenCalled()
  })
})
