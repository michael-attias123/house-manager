import type { ButtonHTMLAttributes, MouseEvent } from 'react'
import { LoaderCircle } from 'lucide-react'
import { cn } from '@/lib/cn'
import { focusRing, hitArea } from './styles'

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger'
type Size = 'sm' | 'md' | 'lg' | 'icon'

const variants: Record<Variant, string> = {
  primary:
    'bg-accent text-on-accent enabled:hover:bg-accent-strong enabled:active:bg-accent-strong',
  secondary:
    'bg-surface-2 text-ink enabled:hover:bg-[color-mix(in_oklab,var(--color-surface-2),var(--color-ink)_7%)] enabled:active:bg-[color-mix(in_oklab,var(--color-surface-2),var(--color-ink)_12%)]',
  ghost: 'text-ink-2 enabled:hover:bg-surface-2 enabled:hover:text-ink enabled:active:bg-surface-2',
  // Text in the surface colour: white on the light theme's deep red, dark on the dark theme's pale red.
  danger:
    'bg-negative text-surface enabled:hover:bg-[color-mix(in_oklab,var(--color-negative),var(--color-ink)_15%)] enabled:active:bg-[color-mix(in_oklab,var(--color-negative),var(--color-ink)_15%)]',
}

/** The spinner keeps the variant's text colour while the label is hidden. */
const spinnerTone: Record<Variant, string> = {
  primary: 'text-on-accent',
  secondary: 'text-ink',
  ghost: 'text-ink-2',
  danger: 'text-surface',
}

// `sm` and `icon` look as before; `hitArea` gives them a 44px tap target.
const sizes: Record<Size, string> = {
  sm: 'h-8 px-3 text-sm',
  md: 'h-11 px-4',
  lg: 'h-13 px-5 text-lg',
  icon: 'h-10 w-10 justify-center',
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant
  size?: Size
  /**
   * Shows a spinner over the label and ignores presses (`aria-busy`, `aria-disabled`), keeping the
   * button's width and keyboard focus. Prefer it over `disabled` for a pending action. Wrap emoji
   * in an element so they hide with the label.
   */
  loading?: boolean
}

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  className,
  type = 'button',
  onClick,
  children,
  'aria-disabled': ariaDisabled,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      aria-busy={loading || undefined}
      aria-disabled={loading || ariaDisabled}
      // Not `disabled`: a disabled button drops focus, and a keyboard user would lose their place.
      // preventDefault also stops a submit button from sending its form.
      onClick={loading ? (e: MouseEvent<HTMLButtonElement>) => e.preventDefault() : onClick}
      className={cn(
        hitArea,
        focusRing,
        'inline-flex shrink-0 items-center justify-center gap-2 rounded-control font-medium transition-[color,background-color,scale,opacity] duration-(--dur-fast) ease-out-soft select-none',
        !loading && 'enabled:active:scale-[0.97] disabled:cursor-not-allowed disabled:opacity-60',
        variants[variant],
        sizes[size],
        className,
        // Transparent text keeps the label in the layout and in the accessible name.
        loading && 'cursor-wait text-transparent! [&>*:not([data-spinner])]:opacity-0',
      )}
      {...props}
    >
      {children}
      {loading && (
        <span data-spinner aria-hidden className="absolute inset-0 grid place-items-center">
          <LoaderCircle
            className={cn(
              'size-[1.15em] animate-spin motion-reduce:animate-[spin_1.6s_linear_infinite]',
              spinnerTone[variant],
            )}
          />
        </span>
      )}
    </button>
  )
}
