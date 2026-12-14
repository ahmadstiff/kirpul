import type { ReactNode } from 'react'
import type { AnalyticsSummary } from '../../hooks/useAnalytics'
import { analytics } from '../../i18n/analytics'
import { formatCompact, formatRp, formatUsd } from '../../lib/format'
import { useT } from '../../lib/i18n'
import { Card, cx } from '../ui'
import { ChangePill } from './ChangePill'
import { sparkPoints } from './spark'

function EstimatePill({ small }: { small?: boolean }) {
  const t = useT(analytics)
  return (
    <span
      className={cx(
        'inline-flex flex-none items-center rounded-full bg-fog font-bold whitespace-nowrap text-ink-2',
        small ? 'h-5 px-2 text-[11px]' : 'h-6 px-2.5 text-xs',
      )}
    >
      {t('estimate')}
    </span>
  )
}

function Tile({ label, value, sub }: { label: ReactNode; value: ReactNode; sub: ReactNode }) {
  return (
    <Card className="px-[22px] py-5">
      <span className="flex items-center gap-2 text-[13px] font-semibold text-muted">{label}</span>
      <span className="num mt-2.5 block text-[28px] font-bold tracking-[-0.035em]" aria-live="polite">
        {value}
      </span>
      <span className="num mt-1 block text-[13px] text-muted">{sub}</span>
    </Card>
  )
}

/** Deretan empat stat untuk desktop (lg). */
export function StatRow({ s, className }: { s: AnalyticsSummary; className?: string }) {
  const t = useT(analytics)
  return (
    <div className={cx('grid-cols-4 gap-4', className)}>
      <Tile
        label={
          <>
            {s.period === 'month' ? t('sentThisMonth') : t('sentThisYear')}
            <ChangePill pct={s.changePct} unit={s.period} />
          </>
        }
        value={formatUsd(s.totalUsd)}
        sub={`≈ Rp ${formatCompact(s.totalIdr)}`}
      />
      <Tile
        label={t('transfers')}
        value={s.count}
        sub={t('statusBreakdown', { claimed: s.claimed, waiting: s.waiting })}
      />
      <Tile
        label={t('avgRateShort')}
        value={formatRp(s.avgRate)}
        sub={s.avgRateIsFallback ? `${t('perToken')} · ${t('currentRateNote')}` : t('perToken')}
      />
      <Tile
        label={
          <>
            {t('savedShort')}
            <EstimatePill small />
          </>
        }
        value={formatRp(s.savedIdr)}
        sub={t('savedSub')}
      />
    </div>
  )
}

/** Dua kartu kecil untuk mobile: rata-rata kurs (dengan sparkline) dan hemat biaya bank. */
export function MiniStats({ s, spark, className }: { s: AnalyticsSummary; spark: number[]; className?: string }) {
  const t = useT(analytics)
  const pts = sparkPoints(spark, 124, 30)
  return (
    <div className={cx('grid grid-cols-2 gap-3', className)}>
      <Card className="px-4 py-3.5">
        <span className="block text-xs text-muted">{t('avgRate')}</span>
        <span className="num mt-1 block text-lg font-bold">{formatRp(s.avgRate)}</span>
        {pts ? (
          <svg width="100%" height="30" viewBox="0 0 124 30" preserveAspectRatio="none" aria-hidden="true" className="mt-1.5 block">
            <polygon points={`0,30 ${pts} 124,30`} className="fill-green-m" opacity=".12" />
            <polyline
              points={pts}
              fill="none"
              className="stroke-green-m"
              strokeWidth="2"
              strokeLinejoin="round"
              strokeLinecap="round"
              vectorEffect="non-scaling-stroke"
            />
          </svg>
        ) : (
          <span className="mt-1.5 block text-xs text-muted">{t('perToken')}</span>
        )}
      </Card>
      <Card className="px-4 py-3.5">
        <span className="block text-xs text-muted">{t('saved')}</span>
        <span className="num mt-1 block text-lg font-bold">{formatRp(s.savedIdr)}</span>
        <span className="mt-2.5 block">
          <EstimatePill />
        </span>
      </Card>
    </div>
  )
}
