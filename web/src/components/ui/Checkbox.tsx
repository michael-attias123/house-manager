import {
  useCallback,
  useId,
  useLayoutEffect,
  useRef,
  type ComponentProps,
  type ReactNode,
} from 'react'
import { Check, Minus } from 'lucide-react'
import { cn } from '@/lib/cn'
import { focusRing, hitArea } from './styles'

export interface CheckboxProps extends Omit<ComponentProps<'input'>, 'type' | 'children'> {
  /** The row's text; tapping anywhere on it toggles. Without it, pass `aria-label`. */
  label?: ReactNode
  /** A second line under the label, read as the checkbox's description. */
  description?: ReactNode
  /** The "some of them" state (for a select-all box); shown as a dash and announced as mixed. */
  indeterminate?: boolean
}

/**
 * A native checkbox drawn in the app's tokens, in a row at least 44px tall.
 * Use it like an `<input type="checkbox">`: `checked` + `onChange`, or `defaultChecked`.
 */
export function Checkbox({
  label,
  description,
  indeterminate = false,
  className,
  id,
  ref,
  'aria-describedby': describedBy,
  ...props
}: CheckboxProps) {
  const autoId = useId()
  const inputId = id ?? autoId
  const labelId = `${inputId}-label`
  const descriptionId = `${inputId}-description`
  const inputRef = useRef<HTMLInputElement | null>(null)

  // `indeterminate` exists only as a DOM property. A click clears it, so it is set again on
  // every render rather than only when the prop changes.
  useLayoutEffect(() => {
    if (inputRef.current) inputRef.current.indeterminate = indeterminate
  })

  const setRefs = useCallback(
    (node: HTMLInputElement | null) => {
      inputRef.current = node
      if (typeof ref === 'function') ref(node)
      else if (ref) ref.current = node
    },
    [ref],
  )

  const hasText = label != null || description != null
  return (
    <label
      className={cn(
        'flex min-h-11 cursor-pointer items-center gap-3 select-none has-disabled:cursor-not-allowed has-disabled:opacity-60',
        description != null && 'items-start py-2.5',
        className,
      )}
    >
      <span className={cn('relative grid size-5 shrink-0 place-items-center', !hasText && hitArea)}>
        <input
          ref={setRefs}
          id={inputId}
          type="checkbox"
          // The wrapping <label> holds both lines; the name is the first one only.
          aria-labelledby={label != null ? labelId : undefined}
          aria-describedby={
            [description != null && descriptionId, describedBy].filter(Boolean).join(' ') ||
            undefined
          }
          className={cn(
            focusRing,
            'peer m-0 size-5 cursor-[inherit] appearance-none rounded-[calc(var(--radius-control)/2)] border-2 border-ink-2 bg-surface transition-colors duration-(--dur-fast) ease-out-soft not-checked:not-indeterminate:enabled:hover:border-ink',
            'checked:border-accent checked:bg-accent indeterminate:border-accent indeterminate:bg-accent',
          )}
          {...props}
        />
        <Check
          aria-hidden
          strokeWidth={3}
          className="pointer-events-none absolute size-3.5 text-on-accent opacity-0 peer-checked:opacity-100 peer-indeterminate:opacity-0"
        />
        <Minus
          aria-hidden
          strokeWidth={3}
          className="pointer-events-none absolute size-3.5 text-on-accent opacity-0 peer-indeterminate:opacity-100"
        />
      </span>
      {hasText && (
        <span className="min-w-0 flex-1 text-sm">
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
        </span>
      )}
    </label>
  )
}
