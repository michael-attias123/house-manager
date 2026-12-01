import type { ReactNode } from 'react'
import { countWord } from '../lib/admin'

/** "<n> הוצאות", with the number isolated for RTL. */
export function Count({ n, one, many }: { n: number; one: string; many: string }) {
  return (
    <>
      <span className="num">{n.toLocaleString('he-IL')}</span> {countWord(n, one, many)}
    </>
  )
}

/** Explains why an action is not offered, or what it does. */
export function Hint({ children }: { children: ReactNode }) {
  return <p className="px-1 text-xs leading-relaxed text-pretty text-ink-2">{children}</p>
}
