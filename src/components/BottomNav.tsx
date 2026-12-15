import { NavLink } from 'react-router'
import { common } from '../i18n/common'
import { useT } from '../lib/i18n'
import { Icon, type IconName } from './Icon'
import { cx } from './ui'

type Item = { to: string; icon: IconName; key: 'navHome' | 'navActivity' | 'navSend' | 'navAnalytics' | 'navProfile'; end?: boolean }
export const NAV_ITEMS: Item[] = [
  { to: '/', icon: 'home', key: 'navHome', end: true },
  { to: '/activity', icon: 'activity', key: 'navActivity' },
  { to: '/send', icon: 'send', key: 'navSend' },
  { to: '/analytics', icon: 'chart', key: 'navAnalytics' },
  { to: '/profile', icon: 'user', key: 'navProfile' },
]

/** Nav mengambang di bawah (mobile). Send di tengah, bulat hitam dengan panah kuning. */
export function BottomNav() {
  const t = useT(common)
  return (
    <nav
      aria-label={t('navMain')}
      className="fixed inset-x-4 bottom-4 z-30 mx-auto flex h-[72px] max-w-[448px] items-center justify-between rounded-[28px] bg-white/92 px-2.5 shadow-nav backdrop-blur [view-transition-name:bottom-nav] lg:hidden"
      style={{ bottom: 'max(16px, env(safe-area-inset-bottom))' }}
    >
      {NAV_ITEMS.map((it) =>
        it.key === 'navSend' ? (
          <NavLink
            key={it.to}
            to={it.to}
            aria-label={t(it.key)}
            className="-mt-[26px] flex size-[60px] flex-none items-center justify-center rounded-full border-4 border-ground bg-ink text-yel shadow-send"
          >
            <Icon name="send" size={26} stroke={2.2} />
          </NavLink>
        ) : (
          <NavLink
            key={it.to}
            to={it.to}
            end={it.end}
            className={({ isActive }) =>
              cx('flex w-[60px] flex-col items-center gap-[3px] no-underline', isActive ? 'text-ink' : 'text-nav-idle')
            }
          >
            {({ isActive }) => (
              <>
                <Icon name={it.icon} size={22} stroke={isActive ? 2 : 1.8} />
                <span className={cx('text-[11px]', isActive ? 'font-bold' : 'font-semibold')}>{t(it.key)}</span>
              </>
            )}
          </NavLink>
        ),
      )}
    </nav>
  )
}
