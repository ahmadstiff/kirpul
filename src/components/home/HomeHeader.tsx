import { useState } from 'react'
import { home } from '../../i18n/home'
import { useT } from '../../lib/i18n'
import { Avatar, IconButton } from '../ui'
import { greetingKey } from './sparkline'

/** Header Home: avatar, sapaan, tombol Analytics (mobile) dan notifikasi. */
export function HomeHeader({ name, dot }: { name: string | null; dot: boolean }) {
  const t = useT(home)
  const [hour] = useState(() => new Date().getHours())
  const greeting = t(greetingKey(hour))
  return (
    <header className="flex h-[52px] flex-none items-center justify-between lg:h-auto">
      <span className="flex items-center gap-2.5 lg:gap-3.5">
        <span className="lg:hidden">
          <Avatar name={name ?? 'K'} size={40} tone="ink" />
        </span>
        <span className="hidden lg:inline-flex">
          <Avatar name={name ?? 'K'} size={48} tone="ink" />
        </span>
        <span className="flex flex-col lg:gap-0.5">
          <span className="text-xs text-muted lg:hidden">{t('welcomeBack')}</span>
          <span className="hidden text-sm text-muted lg:inline">{greeting}</span>
          <h1 className="m-0 text-base leading-normal font-bold lg:text-[24px] lg:leading-tight lg:tracking-[-0.03em]">
            {name ? t('hi', { name }) : t('hiThere')}
          </h1>
        </span>
      </span>
      <span className="flex gap-2">
        <IconButton name="chart" label={t('analytics')} to="/analytics" className="lg:hidden" />
        <IconButton name="bell" label={t('notifications')} to="/activity" dot={dot} />
      </span>
    </header>
  )
}
