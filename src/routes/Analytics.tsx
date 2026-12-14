import { type ReactNode, useState } from 'react'
import { RateChartCard } from '../components/analytics/RateChartCard'
import { RecipientsCard } from '../components/analytics/RecipientsCard'
import { SentCard } from '../components/analytics/SentCard'
import { MiniStats, StatRow } from '../components/analytics/StatTiles'
import { Icon } from '../components/Icon'
import { Card, Chips, CoinGeckoFooter, EmptyState, ErrorState, LinkButton, Skeleton } from '../components/ui'
import { BANK_FEE_RATE, type Period, useAnalytics } from '../hooks/useAnalytics'
import { useChart } from '../hooks/useChart'
import { analytics } from '../i18n/analytics'
import { common } from '../i18n/common'
import { formatPct } from '../lib/format'
import { useT } from '../lib/i18n'

const PERIODS: Period[] = ['month', 'year']

function StatsSkeleton() {
  const t = useT(analytics)
  return (
    <div role="status" aria-label={t('loading')} className="mt-3.5 flex flex-col gap-3 lg:mt-7 lg:gap-6">
      <div className="hidden grid-cols-4 gap-4 lg:grid">
        {[0, 1, 2, 3].map((i) => (
          <Card key={i} className="px-[22px] py-5">
            <Skeleton w="60%" h={13} />
            <Skeleton className="mt-3" w="70%" h={26} />
            <Skeleton className="mt-2" w="45%" h={12} />
          </Card>
        ))}
      </div>
      <div className="grid gap-3 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] lg:gap-6">
        <Card>
          <Skeleton w="40%" h={13} />
          <Skeleton className="mt-2 lg:hidden" w="50%" h={30} />
          <Skeleton className="mt-4 h-[120px] w-full lg:h-[220px]" />
        </Card>
        <Card>
          <Skeleton w="35%" h={15} />
          {[0, 1, 2].map((i) => (
            <div key={i} className="mt-4 flex items-center gap-3">
              <Skeleton w={36} h={36} round />
              <Skeleton className="flex-1" h={12} />
            </div>
          ))}
        </Card>
      </div>
    </div>
  )
}

export default function Analytics() {
  const t = useT(analytics)
  const tc = useT(common)
  const [period, setPeriod] = useState<Period>('month')
  const s = useAnalytics(period)
  const chart = useChart()
  const spark = (chart.data?.points ?? []).slice(-14).map(([, v]) => v)

  let personal: ReactNode
  if (!s.connected) {
    personal = (
      <div className="mt-3.5 lg:mt-7">
        <EmptyState
          icon="wallet"
          title={t('connectTitle')}
          body={t('connectBody')}
          action={
            <LinkButton to="/connect" size="md">
              {tc('connectWallet')}
            </LinkButton>
          }
        />
      </div>
    )
  } else if (s.isError) {
    personal = (
      <div className="mt-3.5 lg:mt-7">
        <ErrorState onRetry={() => s.refetch()} />
      </div>
    )
  } else if (s.isLoading) {
    personal = <StatsSkeleton />
  } else if (!s.hasHistory) {
    personal = (
      <div className="mt-3.5 lg:mt-7">
        <EmptyState
          icon="chart"
          title={t('emptyTitle')}
          body={t('emptyBody')}
          action={
            <LinkButton to="/send" size="md" icon="send">
              {t('emptyAction')}
            </LinkButton>
          }
        />
      </div>
    )
  } else {
    personal = (
      <>
        <StatRow s={s} className="mt-7 hidden lg:grid" />
        <div className="mt-3.5 grid gap-3 lg:mt-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)] lg:items-start lg:gap-6">
          <SentCard s={s} />
          <MiniStats s={s} spark={spark} className="lg:hidden" />
          {s.recipients.length > 0 && <RecipientsCard rows={s.recipients} />}
        </div>
        <p className="m-0 mt-3 flex items-start gap-1.5 text-xs leading-normal text-muted lg:mt-4">
          <Icon name="info" size={14} className="mt-px" />
          {t('feeInfo', { pct: formatPct(BANK_FEE_RATE * 100) })}
        </p>
      </>
    )
  }

  const showPersonal = s.connected && !s.isLoading && !s.isError && s.hasHistory

  return (
    <div className="flex flex-col">
      <header className="flex min-h-[52px] flex-none items-center justify-between gap-3">
        <h1 className="m-0 text-2xl font-bold tracking-[-0.03em] lg:text-[32px] lg:tracking-[-0.04em]">{t('title')}</h1>
        {showPersonal && (
          <Chips
            label={t('periodLabel')}
            value={period}
            onChange={setPeriod}
            items={PERIODS.map((p) => ({ value: p, label: t(p) }))}
          />
        )}
      </header>

      {personal}

      <RateChartCard
        yourAvg={showPersonal && !s.avgRateIsFallback ? s.avgRate : null}
        className="mt-3 lg:mt-6 lg:px-6 lg:py-[22px]"
      />

      <CoinGeckoFooter className="lg:text-left" align="center" />
    </div>
  )
}
