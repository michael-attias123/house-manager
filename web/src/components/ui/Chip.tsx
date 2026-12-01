import type { ButtonHTMLAttributes } from 'react'
import { cn } from '@/lib/cn'
import { focusRing, hitArea } from './styles'

export interface ChipProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  /** A toggle chip when set (exposed as `aria-pressed`); an action chip when left out. */
  selected?: boolean
}

/** A pill-shaped toggle or quick action. 36px tall, with a 44px tap target. */
export function Chip({ selected, className, type = 'button', ...props }: ChipProps) {
  return (
    <button
      type={type}
      aria-pressed={selected}
      className={cn(
        hitArea,
        focusRing,
        'inline-flex h-9 shrink-0 items-center gap-1.5 rounded-full border px-3.5 text-sm font-medium transition-[color,background-color,border-color,scale] duration-(--dur-fast) ease-out-soft select-none enabled:active:scale-[0.96] disabled:cursor-not-allowed disabled:opacity-60',
        selected
          ? 'border-accent bg-accent-soft text-accent-ink'
          : 'border-line bg-surface text-ink-2 enabled:hover:border-ink-3 enabled:hover:text-ink',
        className,
      )}
      {...props}
    />
  )
}
