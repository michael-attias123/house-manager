import { useEffect, useState } from 'react'
import { Minus, Plus } from 'lucide-react'
import { cn } from '@/lib/cn'
import { focusRing } from '@/components/ui/tones'

interface QuantityStepperProps {
  name: string
  quantity: number
  unit: string | null
  onChange: (quantity: number) => void
}

const CLOSE_AFTER_MS = 3000

const stepButton = cn(
  'flex size-11 items-center justify-center rounded-control text-ink transition-colors duration-(--dur-fast) ease-out-soft',
  'enabled:active:bg-line disabled:text-ink-3 disabled:opacity-50',
  focusRing,
)

/** The quantity as a 44px pill; a tap opens − n + in place, which closes by itself. */
export function QuantityStepper({ name, quantity, unit, onChange }: QuantityStepperProps) {
  const [open, setOpen] = useState(false)
  const [touched, setTouched] = useState(0)

  useEffect(() => {
    if (!open) return
    const timer = setTimeout(() => setOpen(false), CLOSE_AFTER_MS)
    return () => clearTimeout(timer)
  }, [open, touched])

  const label = `${quantity}${unit ? ` ${unit}` : ''}`

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className={cn(
          'num flex h-11 min-w-11 shrink-0 items-center justify-center rounded-control px-2 text-sm transition-colors duration-(--dur-fast)',
          quantity === 1
            ? 'text-ink-3 hover:bg-surface-2 active:bg-surface-2'
            : 'bg-surface-2 font-medium text-ink active:bg-line',
          focusRing,
        )}
        aria-label={`כמות של ${name}: ${label}. שינוי כמות`}
      >
        ×{label}
      </button>
    )
  }

  const step = (delta: number) => {
    setTouched((n) => n + 1)
    onChange(Math.max(1, quantity + delta))
  }

  return (
    <div
      className="flex shrink-0 items-center rounded-control bg-surface-2"
      role="group"
      aria-label={`כמות של ${name}`}
    >
      <button
        type="button"
        onClick={() => step(-1)}
        disabled={quantity <= 1}
        className={stepButton}
        aria-label="פחות"
      >
        <Minus size={18} aria-hidden />
      </button>
      <span className="num min-w-6 text-center text-sm font-medium" aria-live="polite">
        {label}
      </span>
      <button type="button" onClick={() => step(1)} className={stepButton} aria-label="יותר">
        <Plus size={18} aria-hidden />
      </button>
    </div>
  )
}
