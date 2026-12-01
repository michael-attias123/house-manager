import { Suspense, useEffect } from 'react'
import { Link, NavLink, Outlet, useLocation, useMatches } from 'react-router-dom'
import { House, MoreHorizontal, type LucideIcon } from 'lucide-react'
import { cn } from '@/lib/cn'
import { reportPageView } from '@/lib/telemetry'
import { ErrorBoundary } from '@/components/ErrorBoundary'
import { Loading } from '@/components/ui/Feedback'
import { PageHeader } from '@/components/ui/PageHeader'
import { focusRing, focusRingInset } from '@/components/ui/tones'
import { hitArea } from '@/components/ui/styles'
import { useHousehold } from '@/features/household/HouseholdProvider'
import { featureForPath, moreFeatures, primaryNav } from './features'
import { greeting } from './home/greeting'
import type { RouteHandle } from './types'

const NAV = primaryNav()

export function Layout() {
  const { pathname } = useLocation()
  const { household, me } = useHousehold()
  const matches = useMatches()
  // The path only (routes take no parameters); never the query string or hash.
  useEffect(() => reportPageView(pathname), [pathname])
  const feature = featureForPath(pathname)
  const group = NAV.find((n) => n.tabs && n.paths.includes(feature?.path ?? ''))
  // A page of a feature may name itself (route handle), e.g. "ההצעות שלי" under לאן יוצאים.
  const routeTitle = matches.map((m) => (m.handle as RouteHandle | undefined)?.title).findLast(Boolean)
  const home = pathname === '/'
  const title = home ? household.name : pathname === '/more' ? 'עוד' : (routeTitle ?? feature?.title ?? '')
  const subtitle = home
    ? `${greeting(new Date().getHours())}${me ? `, ${me.display_name}` : ''}`
    : undefined
  // A page without a nav entry (admin) is reached from "עוד", so it highlights that.
  const inMore =
    pathname === '/more' || moreFeatures().some((f) => f.path === feature?.path) || (feature != null && !feature.nav)

  return (
    <div className="mx-auto min-h-dvh max-w-lg">
      <header className="pt-safe sticky top-0 z-(--z-nav) bg-page">
        <PageHeader title={title} subtitle={subtitle} className="px-4" />
        {group?.tabs && (
          // The group's pages as sibling tabs; each is a link, so the current one is aria-current.
          <nav aria-label={group.title} className="px-4 pb-2">
            <div className="flex rounded-control bg-surface-2 p-1">
              {group.tabs.map((tab) => (
                <NavLink
                  key={tab.to}
                  to={tab.to}
                  className={({ isActive }) =>
                    cn(
                      hitArea,
                      focusRing,
                      'flex min-h-9 flex-1 items-center justify-center rounded-[calc(var(--radius-control)-0.25rem)] px-3 text-sm font-medium transition-colors duration-(--dur-fast) ease-out-soft focus-visible:outline-offset-0',
                      isActive ? 'bg-accent-soft text-accent-ink' : 'text-ink-2 hover:text-ink',
                    )
                  }
                >
                  {tab.title}
                </NavLink>
              ))}
            </div>
          </nav>
        )}
      </header>

      {/* One bottom rule for every page: clear of the nav, the safe area and a Fab above it. */}
      <main className="px-4 pt-1 pb-[calc(var(--float-bottom)+4.5rem)]">
        <ErrorBoundary key={pathname}>
          <Suspense fallback={<Loading />}>
            <Outlet />
          </Suspense>
        </ErrorBoundary>
      </main>

      <nav
        aria-label="ניווט ראשי"
        className="pb-safe fixed inset-x-0 bottom-0 z-(--z-nav) border-t border-line bg-surface"
      >
        <ul className="mx-auto flex h-(--nav-h) max-w-lg">
          <NavItem to="/" title="בית" icon={House} active={home} />
          {NAV.map((entry) => (
            <NavItem
              key={entry.key}
              to={entry.to}
              title={entry.title}
              icon={entry.icon}
              active={entry.paths.some((p) => pathname === p || pathname.startsWith(`${p}/`))}
            />
          ))}
          <NavItem to="/more" title="עוד" icon={MoreHorizontal} active={inMore} />
        </ul>
      </nav>
    </div>
  )
}

function NavItem({
  to,
  title,
  icon: Icon,
  active,
}: {
  to: string
  title: string
  icon: LucideIcon
  active: boolean
}) {
  return (
    <li className="flex flex-1">
      <Link
        to={to}
        aria-current={active ? 'page' : undefined}
        className={cn(
          focusRingInset,
          'flex min-h-11 flex-1 flex-col items-center justify-center gap-1 text-xs font-medium transition-colors duration-(--dur-fast) ease-out-soft',
          active ? 'text-accent-ink' : 'text-ink-2 hover:text-ink',
        )}
      >
        <span
          className={cn(
            'flex h-7 w-14 items-center justify-center rounded-full transition-colors duration-(--dur-fast) ease-out-soft',
            active && 'bg-accent-soft',
          )}
        >
          <Icon size={22} strokeWidth={active ? 2.2 : 1.8} aria-hidden />
        </span>
        {title}
      </Link>
    </li>
  )
}
