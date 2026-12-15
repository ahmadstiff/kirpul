import { useEffect } from 'react'
import { Outlet, useLocation, useMatches } from 'react-router'
import { useLang } from '../lib/i18n'
import { shellOf } from '../lib/shell'
import { BottomNav } from './BottomNav'
import { Sidebar } from './Sidebar'
import { cx } from './ui'

/**
 * Tiga varian layout:
 * - app: bottom nav mengambang (mobile) + sidebar (desktop). Home, Activity, Analytics, Profile.
 * - flow: tanpa bottom nav di mobile, sidebar di desktop, isi selebar 480. Connect dan alur Send.
 * - bare: tanpa nav sama sekali. Welcome, halaman klaim (penerima tanpa akun).
 */
export function AppShell({ bare = false }: { bare?: boolean }) {
  const shell = shellOf(useMatches())
  const { pathname } = useLocation()
  const lang = useLang((s) => s.lang)
  useEffect(() => {
    document.documentElement.lang = lang
  }, [lang])
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  if (bare) {
    return (
      <div className="min-h-dvh">
        <Outlet />
      </div>
    )
  }
  return (
    <div className="min-h-dvh">
      <div className="mx-auto flex max-w-desktop items-start gap-10 lg:px-10 lg:pt-6 lg:pb-14">
        <Sidebar />
        <main
          className={cx(
            'mx-auto flex min-h-dvh w-full min-w-0 flex-col px-5 pt-3 lg:min-h-0 lg:px-0 lg:pt-2',
            shell === 'app' ? 'max-w-mobile pb-[112px] lg:max-w-none lg:pb-0' : 'max-w-mobile pb-6 lg:max-w-[480px]',
          )}
        >
          <Outlet />
        </main>
      </div>
      {shell === 'app' && <BottomNav />}
    </div>
  )
}
