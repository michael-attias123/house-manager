import { useId, type ButtonHTMLAttributes, type ReactNode } from 'react'
import { cn } from '@/lib/cn'
import { focusRing, hitArea } from './styles'

export interface SwitchProps extends Omit<
  ButtonHTMLAttributes<HTMLButtonElement>,
  'type' | 'role' | 'children' | 'onChange' | 'aria-checked'
> {
  checked: boolean
  onCheckedChange: (checked: boolean) => void
  /** The row's text; tapping it toggles too. Without it, pass `aria-label`. */
  label?: ReactNode
  /** A second line under the label, read as the switch's description. */
  description?: ReactNode
}

/**
 * An on/off setting that applies at once (`role="switch"`). With a `label` it renders a full row,
 * text at the start and the switch at the end; `className` goes on that row.
 */
export function Switch({
  checked,
  onCheckedChange,
  label,
  description,
  className,
  id,
  onClick,
  'aria-describedby': describedBy,
  ...props
}: SwitchProps) {
  const autoId = useId()
  const buttonId = id ?? autoId
  const labelId = `${buttonId}-label`
  const descriptionId = `${buttonId}-description`
  const hasText = label != null || description != null

  const control = (
    <button
      type="button"
      role="switch"
      id={buttonId}
      aria-checked={checked}
      aria-labelledby={label != null ? labelId : undefined}
      aria-describedby={
        [description != null && descriptionId, describedBy].filter(Boolean).join(' ') || undefined
      }
      onClick={(e) => {
        onClick?.(e)
        if (!e.defaultPrevented) onCheckedChange(!checked)
      }}
      className={cn(
        hitArea,
        focusRing,
        'inline-flex h-8 w-13 shrink-0 cursor-pointer items-center rounded-full border-2 transition-colors duration-(--dur-fast) ease-out-soft disabled:cursor-not-allowed disabled:opacity-60',
        checked ? 'border-accent bg-accent' : 'border-ink-2 bg-surface-2',
        !hasText && className,
      )}
      {...props}
    >
      {/* Off: a small thumb at the start. On: a larger one at the end (translate flips for RTL). */}
      <span
        aria-hidden
        className={cn(
          'pointer-events-none block rounded-full transition-[translate,width,height,background-color] duration-(--dur-base) ease-out-soft',
          checked
            ? 'size-6 translate-x-5.5 bg-on-accent rtl:-translate-x-5.5'
            : 'size-4 translate-x-1.5 bg-ink-2 rtl:-translate-x-1.5',
        )}
      />
    </button>
  )

  if (!hasText) return control
  return (
    <div
      className={cn('flex min-h-11 items-center gap-3', description != null && 'py-2', className)}
    >
      <label htmlFor={buttonId} className="min-w-0 flex-1 cursor-pointer text-sm select-none">
        {label != null && (
          <span id={labelId} className="block text-ink">
            {label}
          </span>
        )}
        {description != null && (
          <span id={descriptionId} className="block text-ink-2">
            {description}
          </span>
        )}
      </label>
      {control}
    </div>
  )
}
