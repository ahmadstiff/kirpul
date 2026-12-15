import type { ReactNode } from 'react'
import { Link } from 'react-router'
import { Logo } from '../Brand'
import { common } from '../../i18n/common'
import { useT } from '../../lib/i18n'
import { cx, LangSwitch } from '../ui'

/**
 * Kerangka layar klaim (shell bare, tanpa sidebar).
 * Mobile: satu kolom 480. Desktop (lg): header logo, dua kolom 440 + sisa, amplop di kiri.
 * logoOnMobile=false untuk layar yang memakai TopBar di mobile.
 */
export function ClaimLayout({
  aside,
  asideOnMobile = false,
  logoOnMobile = true,
  children,
}: {
  aside?: ReactNode
  asideOnMobile?: boolean
  logoOnMobile?: boolean
  children: ReactNode
}) {
  const t = useT(common)
  return (
    <div className="mx-auto flex min-h-dvh w-full max-w-mobile flex-col px-5 pt-3 pb-[max(24px,env(safe-area-inset-bottom))] lg:max-w-desktop lg:px-10 lg:pt-0 lg:pb-16">
      <header
        className={cx(
          'h-[52px] flex-none items-center justify-between lg:flex lg:h-20',
          logoOnMobile ? 'flex' : 'hidden',
        )}
      >
        <Link to="/" aria-label={t('navHome')} className="rounded-lg">
          <Logo size={28} />
        </Link>
        <LangSwitch />
      </header>
      <div className="flex flex-1 flex-col lg:grid lg:flex-none lg:grid-cols-[minmax(0,440px)_minmax(0,1fr)] lg:items-start lg:gap-14 lg:pt-10">
        {aside && (
          <aside className={cx('flex-col lg:sticky lg:top-6', asideOnMobile ? 'flex' : 'hidden lg:flex')}>{aside}</aside>
        )}
        <main className={cx('flex min-w-0 flex-1 flex-col', !aside && 'lg:col-span-2')}>{children}</main>
      </div>
    </div>
  )
}

/** Langkah bernomor kecil (cara kerja, cari alamat deposit, langkah berikutnya). */
export function StepList({ title, steps, className }: { title: ReactNode; steps: ReactNode[]; className?: string }) {
  return (
    <section className={cx('rounded-card bg-surface p-4 shadow-soft', className)}>
      <h2 className="m-0 mb-3 text-[13px] font-bold text-muted">{title}</h2>
      <ol className="m-0 flex list-none flex-col gap-3 p-0">
        {steps.map((s, i) => (
          <li key={i} className="flex items-center gap-3">
            <span className="num flex size-[26px] flex-none items-center justify-center rounded-full bg-ink text-xs font-bold text-yel">
              {i + 1}
            </span>
            <span className="text-sm font-semibold">{s}</span>
          </li>
        ))}
      </ol>
    </section>
  )
}
