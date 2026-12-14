import { useWallet } from '@solana/wallet-adapter-react'
import { NavLink } from 'react-router'
import { common } from '../i18n/common'
import { shortAddress } from '../lib/format'
import { useT } from '../lib/i18n'
import { Logo } from './Brand'
import { NAV_ITEMS } from './BottomNav'
import { Icon } from './Icon'
import { cx, LangSwitch } from './ui'

/** Sidebar desktop (lg ke atas), sticky. */
export function Sidebar() {
  const t = useT(common)
  const { publicKey } = useWallet()
  return (
    <aside className="sticky top-6 hidden min-h-[calc(100dvh-48px)] w-60 flex-none flex-col gap-8 rounded-[28px] bg-white/78 px-4 py-6 shadow-soft lg:flex">
      <NavLink to="/" className="px-2 no-underline">
        <Logo size={29} />
      </NavLink>
      <nav aria-label={t('navMain')} className="flex flex-col gap-1">
        {NAV_ITEMS.map((it) => (
          <NavLink
            key={it.to}
            to={it.to}
            end={it.end}
            className={({ isActive }) =>
              cx(
                'flex h-12 items-center gap-3 rounded-2xl px-4 text-[15px] no-underline',
                isActive ? 'bg-ink font-bold text-white' : 'font-semibold text-ink-2 hover:bg-fog',
              )
            }
          >
            <Icon name={it.icon} size={20} />
            {t(it.key)}
          </NavLink>
        ))}
      </nav>
      <div className="grow" />
      <div className="flex flex-col gap-3 px-1">
        {publicKey && (
          <span className="flex h-10 items-center gap-2 rounded-full bg-fog px-3.5 font-mono text-[13px] text-ink-2">
            <Icon name="wallet" size={16} />
            {shortAddress(publicKey.toBase58())}
          </span>
        )}
        <LangSwitch className="self-start" />
      </div>
    </aside>
  )
}
