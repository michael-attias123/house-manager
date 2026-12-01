import type { ComponentPropsWithoutRef, ElementType, HTMLAttributes } from 'react'
import { cn } from '@/lib/cn'
import { focusRing } from './tones'

type CardOwnProps<T extends ElementType> = {
  /** The element to render: 'div' (default), 'section', 'article', 'li', 'button', or a component such as Link. */
  as?: T
  /** Hover, press and focus styles, for a card that is itself a link or button. */
  interactive?: boolean
  className?: string
}

export type CardProps<T extends ElementType = 'div'> = CardOwnProps<T> &
  Omit<ComponentPropsWithoutRef<T>, keyof CardOwnProps<T>>

const interactiveCard = cn(
  'block w-full text-start transition-colors duration-(--dur-fast) hover:bg-surface-2/60 active:bg-surface-2',
  focusRing,
)

/** A surface for one piece of content. For lists of rows use ListGroup; never put a card in a card. */
export function Card<T extends ElementType = 'div'>({
  as,
  interactive,
  className,
  ...props
}: CardProps<T>) {
  const Component: ElementType = as ?? 'div'
  const buttonDefaults = Component === 'button' ? { type: 'button' } : {}
  return (
    <Component
      {...buttonDefaults}
      className={cn(
        'rounded-card border border-line bg-surface p-4',
        interactive && interactiveCard,
        className,
      )}
      {...props}
    />
  )
}

export function CardTitle({ className, ...props }: HTMLAttributes<HTMLHeadingElement>) {
  return <h2 className={cn('text-base font-semibold text-ink', className)} {...props} />
}
