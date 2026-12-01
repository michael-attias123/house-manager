import { ChevronLeft, ChevronRight, type LucideProps } from 'lucide-react'
import { cn } from '@/lib/cn'

// Drawn for right-to-left (the app's direction) and mirrored under an LTR
// ancestor, so "back" and "forward" follow the reading direction.

/** Points back: right in RTL, left in LTR. */
export function BackIcon({ className, ...props }: Omit<LucideProps, 'ref'>) {
  return <ChevronRight aria-hidden className={cn('ltr:-scale-x-100', className)} {...props} />
}

/** Points forward ("opens"): left in RTL, right in LTR. */
export function ForwardIcon({ className, ...props }: Omit<LucideProps, 'ref'>) {
  return <ChevronLeft aria-hidden className={cn('ltr:-scale-x-100', className)} {...props} />
}
