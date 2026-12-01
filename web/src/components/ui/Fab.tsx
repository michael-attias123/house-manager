import type { ButtonHTMLAttributes } from 'react'
import { cn } from '@/lib/cn'
import { focusRing } from './tones'

/**
 * Floating action button: above the bottom navigation, at the end side of the
 * centred max-w-lg column (1rem inside its edge, and never closer than 1rem to
 * the screen's). Icon plus a short label; an icon alone needs an aria-label.
 */
export function Fab({
  className,
  type = 'button',
  ...props
}: ButtonHTMLAttributes<HTMLButtonElement>) {
  return (
    <button
      type={type}
      className={cn(
        'fixed end-[max(1rem,calc(50%_-_15rem))] bottom-(--float-bottom) z-(--z-fab)',
        'inline-flex h-14 min-w-14 items-center justify-center gap-2 rounded-card px-5 font-medium select-none',
        'bg-accent text-on-accent shadow-raised hover:bg-accent-strong active:scale-[0.97]',
        'transition-[background-color,scale] duration-(--dur-fast) ease-out-soft',
        'disabled:cursor-not-allowed disabled:opacity-60',
        focusRing,
        'focus-visible:outline-offset-3',
        className,
      )}
      {...props}
    />
  )
}
