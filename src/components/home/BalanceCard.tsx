import { useState } from 'react'
import { Link } from 'react-router'
import { useTokenBalances } from '../../hooks/useTokenBalances'
import { home } from '../../i18n/home'
import { formatRp, formatUsd } from '../../lib/format'
import { usePortfolio } from '../../hooks/usePortfolio'
import { useT } from '../../lib/i18n'
import { useOnboarding } from '../../stores/onboarding'
import { AccentRings, TokenPair } from '../Brand'
import { Icon, type IconName } from '../Icon'
import { cx, Skeleton } from '../ui'
import { ClaimLinkSheet } from './ClaimLinkSheet'
import { TopUpSheet } from './TopUpSheet'

const actionCls = 'flex flex-1 flex-col items-center gap-1.5 border-0 bg-transparent text-ink-2 no-underline'

function ActionIcon({ name }: { name: IconName }) {
  return (
    <span className="flex size-10 items-center justify-center rounded-full border-[1.5px] border-line text-ink">
      <Icon name={name} size={20} />
    </span>
  )
}

const Divider = () => <span aria-hidden="true" className="h-9 w-px bg-line" />

/** Kartu saldo: bingkai putih, isi kuning, total USDC+USDT, dan tiga aksi. */
export function BalanceCard({ className }: { className?: string }) {
  const t = useT(home)
  const balances = useTokenBalances()
  const portfolio = usePortfolio()
  const totalIdr = portfolio.data?.totalIdr ?? null
  const hide = useOnboarding((s) => s.hideBalance)
  const toggle = useOnboarding((s) => s.toggleHideBalance)
  const [sheet, setSheet] = useState<'claim' | 'topup' | null>(null)

  return (
    <div className={cx('flex-none rounded-frame bg-surface px-2 pt-2 pb-2.5 shadow-soft', className)}>
      <div className="relative overflow-hidden rounded-card bg-yel px-5 pt-[18px] pb-6 text-center">
        <AccentRings opacity={0.22} />
        <div className="relative">
          <div className="flex items-center justify-center gap-2">
            <TokenPair size={20} />
            <span className="text-[15px] font-bold">{t('totalBalance')}</span>
          </div>
          <button
            type="button"
            onClick={toggle}
            aria-pressed={hide}
            aria-label={hide ? t('showBalance') : t('hideBalance')}
            className="absolute -top-0.5 right-0 flex size-8 items-center justify-center rounded-full border-0 bg-transparent text-ink"
          >
            <Icon name="eyeoff" size={20} />
          </button>
          <div className="mt-3 flex h-[53px] items-center justify-center" aria-live="polite">
            {hide ? (
              <span className="num text-[44px] leading-none font-bold tracking-[-0.04em]" aria-label={t('hidden')}>
                ••••••
              </span>
            ) : balances.isLoading ? (
              <Skeleton w={190} h={44} />
            ) : balances.isError ? (
              <button
                type="button"
                onClick={() => void balances.refetch()}
                className="flex items-center gap-1.5 border-0 bg-transparent text-sm font-semibold text-yel-ink"
              >
                <Icon name="refresh" size={16} />
                {t('balanceError')}
              </button>
            ) : (
              <span className="num text-[44px] leading-none font-bold tracking-[-0.04em]">
                {formatUsd(balances.totalUsd)}
              </span>
            )}
          </div>
          {!hide && totalIdr != null && !balances.isLoading && (
            <p className="num m-0 mt-1.5 text-sm font-semibold text-yel-ink">≈ {formatRp(totalIdr)}</p>
          )}
        </div>
      </div>
      <div className="flex items-center px-1.5 pt-4 pb-1.5">
        <Link to="/send" className={actionCls}>
          <ActionIcon name="send" />
          <span className="text-[13px] font-semibold">{t('send')}</span>
        </Link>
        <Divider />
        <button type="button" className={actionCls} onClick={() => setSheet('claim')}>
          <ActionIcon name="link" />
          <span className="text-[13px] font-semibold">{t('claimLink')}</span>
        </button>
        <Divider />
        <button type="button" className={actionCls} onClick={() => setSheet('topup')}>
          <ActionIcon name="plus" />
          <span className="text-[13px] font-semibold">{t('topUp')}</span>
        </button>
      </div>
      <ClaimLinkSheet open={sheet === 'claim'} onClose={() => setSheet(null)} />
      <TopUpSheet open={sheet === 'topup'} onClose={() => setSheet(null)} />
    </div>
  )
}
