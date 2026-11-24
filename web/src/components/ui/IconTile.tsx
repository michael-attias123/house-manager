import { isValidElement, type ComponentType, type HTMLAttributes, type ReactNode } from 'react'
import type { LucideIcon, LucideProps } from 'lucide-react'
import { cn } from '@/lib/cn'
import { softTone, type Tone } from './tones'

/** An icon given as a lucide component (`Receipt`) or as something already rendered. */
export type IconSource = LucideIcon | ReactNode

/** True for a component (a lucide icon is a forwardRef object), false for a rendered node. */
export function isIconComponent(icon: unknown): icon is ComponentType<LucideProps> {
  if (typeof icon === 'function') return true
  return typeof icon === 'object' && icon !== null && !isValidElement(icon) && '$$typeof' in icon
}

/** Renders an IconSource: a component at `size`, anything else as given. */
export function renderIcon(icon: IconSource, size: number, className?: string): ReactNode {
  if (isIconComponent(icon)) {
    const Icon = icon
    return <Icon size={size} className={className} aria-hidden />
  }
  return icon
}

export type IconTileSize = 'sm' | 'md' | 'lg'

const sizes: Record<IconTileSize, { box: string; icon: number; text: string }> = {
  sm: { box: 'h-8 w-8', icon: 16, text: 'text-base' },
  md: { box: 'h-10 w-10', icon: 20, text: 'text-xl' },
  lg: { box: 'h-14 w-14', icon: 26, text: 'text-2xl' },
}

export interface IconTileProps extends Omit<HTMLAttributes<HTMLSpanElement>, 'children'> {
  /** A lucide component (`Receipt`) or a rendered node. Or pass `children`. */
  icon?: IconSource
  /** Content instead of `icon`: an initial, or a stored emoji (data, not decoration). */
  children?: ReactNode
  /** sm 32px, md 40px (default), lg 56px (empty states). */
  size?: IconTileSize
  tone?: Tone
  /** Names the tile for screen readers; without it the tile is decorative. */
  label?: string
}

/** The one soft circle behind an icon: list rows, cards, empty states. */
export function IconTile({
  icon,
  children,
  size = 'md',
  tone = 'neutral',
  label,
  className,
  ...props
}: IconTileProps) {
  const s = sizes[size]
  return (
    <span
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-full leading-none select-none',
        s.box,
        s.text,
        softTone[tone],
        className,
      )}
      {...props}
    >
      {icon !== undefined ? renderIcon(icon, s.icon) : children}
    </span>
  )
}
