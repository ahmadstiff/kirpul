import { useEffect, useLayoutEffect, ViewTransition } from 'react'
import { Outlet, useLocation, useMatches } from 'react-router'
import { useLang } from '../lib/i18n'
import { shellOf } from '../lib/shell'
import { BottomNav } from './BottomNav'
import { Sidebar } from './Sidebar'
import { cx } from './ui'

/**
 * Three layouts:
 * - app: floating bottom nav (mobile) + sidebar (desktop). Home, Activity, Analytics, Profile.
 * - flow: no bottom nav on mobile; sidebar and a centered panel with 480px content on desktop. Connect and the Send flow.
 * - bare: no navigation. Welcome and the recipient claim pages.
 */
export function AppShell({ bare = false }: { bare?: boolean }) {
  const shell = shellOf(useMatches())
  const { pathname } = useLocation()
  const lang = useLang((s) => s.lang)
  useEffect(() => {
    document.documentElement.lang = lang
  }, [lang])
  // Must run before the view transition snapshots the new page.
  useLayoutEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  if (bare) {
    return (
      <ViewTransition default="page">
        <div className="min-h-dvh">
          <Outlet />
        </div>
      </ViewTransition>
    )
  }
  return (
    <div className="min-h-dvh">
      <div className="flex items-start lg:gap-6 lg:p-6">
        <Sidebar />
        <ViewTransition default="page">
          <main
            className={cx(
              'mx-auto flex min-h-dvh w-full min-w-0 flex-col px-5 pt-3 lg:min-h-0',
              shell === 'app'
                ? 'max-w-mobile pb-[112px] lg:max-w-desktop lg:px-0 lg:pt-2 lg:pb-0'
                : 'max-w-mobile pb-6 lg:max-w-[544px] lg:rounded-frame lg:bg-white/55 lg:p-8 lg:shadow-soft',
            )}
          >
            <Outlet />
          </main>
        </ViewTransition>
      </div>
      {shell === 'app' && <BottomNav />}
    </div>
  )
}
