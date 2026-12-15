import { useCallback, useMemo } from 'react'
import { useSearchParams } from 'react-router'
import { ActivityDetailSheet } from '../components/activity/ActivityDetailSheet'
import {
  ACTIVITY_FILTERS,
  type ActivityFilter,
  groupByDay,
  matchesFilter,
  parseFilter,
} from '../components/activity/activityLogic'
import { ExpiredBanner } from '../components/activity/ExpiredBanner'
import { useRefundFlow } from '../components/activity/useRefundFlow'
import { TransferRow } from '../components/TransferRow'
import { Button, Chips, CoinGeckoFooter, EmptyState, ErrorState, LinkButton, LoadingList, Pill } from '../components/ui'
import { type ActivityItem, useActivity } from '../hooks/useActivity'
import { activity } from '../i18n/activity'
import { common } from '../i18n/common'
import { formatShortDate } from '../lib/format'
import { useT } from '../lib/i18n'

/** Banner kedaluwarsa paling banyak tiga, sisanya tetap terlihat di daftar. */
const MAX_BANNERS = 3

export default function Activity() {
  const t = useT(activity)
  const tc = useT(common)
  const [params, setParams] = useSearchParams()
  const filter = parseFilter(params.get('filter'))
  const detailId = params.get('detail')
  const { items, expired, isLoading, isError, refetch, connected } = useActivity()

  const setFilter = (f: ActivityFilter) =>
    setParams(
      (p) => {
        const next = new URLSearchParams(p)
        if (f === 'all') next.delete('filter')
        else next.set('filter', f)
        next.delete('detail')
        return next
      },
      { replace: true },
    )

  const closeDetail = useCallback(
    () =>
      setParams(
        (p) => {
          const next = new URLSearchParams(p)
          next.delete('detail')
          return next
        },
        { replace: true },
      ),
    [setParams],
  )

  const refund = useRefundFlow(closeDetail)

  const groups = useMemo(() => groupByDay(items.filter((i) => matchesFilter(i, filter))), [items, filter])
  const detail = detailId ? items.find((i) => i.id === detailId) : undefined

  const rowTarget = (item: ActivityItem) => {
    if (item.kind === 'link' && item.status === 'waiting') return `/send/share/${item.id}`
    const next = new URLSearchParams(params)
    next.set('detail', item.id)
    return `/activity?${next.toString()}`
  }

  const dayLabel = (g: (typeof groups)[number]) =>
    g.kind === 'today' ? t('today') : g.kind === 'yesterday' ? t('yesterday') : formatShortDate(g.day)

  const showBanners = filter === 'all' || filter === 'waiting'

  return (
    <div className="flex flex-col lg:max-w-[760px]">
      <header className="flex h-[52px] flex-none items-center justify-between">
        <h1 className="m-0 text-2xl font-bold tracking-[-0.03em] lg:text-[32px] lg:tracking-[-0.04em]">{t('title')}</h1>
      </header>

      {!connected ? (
        <div className="mt-4">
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
      ) : (
        <>
          <div className="mt-3">
            <Chips
              label={t('filterLabel')}
              value={filter}
              onChange={setFilter}
              items={ACTIVITY_FILTERS.map((f) => ({ value: f, label: t(f) }))}
            />
          </div>

          {showBanners && expired.length > 0 && (
            <div className="mt-4 flex flex-col gap-2">
              {expired.slice(0, MAX_BANNERS).map((item) => (
                <ExpiredBanner
                  key={item.id}
                  item={item}
                  onRefund={refund.start}
                  busy={refund.busy && refund.pendingId === item.id}
                  disabled={refund.busy}
                />
              ))}
            </div>
          )}

          {isError ? (
            <div className="mt-5">
              <ErrorState onRetry={() => refetch()} />
            </div>
          ) : isLoading ? (
            <div className="mt-5">
              <LoadingList rows={4} label={t('loading')} />
            </div>
          ) : items.length === 0 ? (
            <div className="mt-5">
              <EmptyState
                icon="send"
                title={t('emptyTitle')}
                body={t('emptyBody')}
                action={
                  <LinkButton to="/send" size="md" icon="send">
                    {t('emptyAction')}
                  </LinkButton>
                }
              />
            </div>
          ) : groups.length === 0 ? (
            <div className="mt-5">
              <EmptyState
                icon="activity"
                title={t('emptyFilterTitle')}
                body={t('emptyFilterBody')}
                action={
                  <Button size="md" kind="white" onClick={() => setFilter('all')}>
                    {t('showAll')}
                  </Button>
                }
              />
            </div>
          ) : (
            groups.map((g, i) => (
              <section key={g.day} aria-labelledby={`day-${g.day}`}>
                <h2
                  id={`day-${g.day}`}
                  className={i === 0 ? 'm-0 mt-5 mb-2 text-[13px] font-bold text-muted' : 'm-0 mt-[18px] mb-2 text-[13px] font-bold text-muted'}
                >
                  {dayLabel(g)}
                </h2>
                <div className="flex flex-col gap-2">
                  {g.items.map((item) => (
                    <TransferRow
                      key={item.id}
                      item={item}
                      to={rowTarget(item)}
                      subtitle={
                        item.status === 'expired' ? (
                          <span className="flex items-center gap-1.5">
                            <Pill kind="exp">{tc('statusExpired')}</Pill>
                            {item.expiresAt ? formatShortDate(item.expiresAt) : null}
                          </span>
                        ) : undefined
                      }
                    />
                  ))}
                </div>
              </section>
            ))
          )}
          {items.length > 0 && <CoinGeckoFooter />}
        </>
      )}

      {detail && (
        <ActivityDetailSheet
          item={detail}
          onClose={closeDetail}
          onRefund={refund.start}
          refundBusy={refund.busy && refund.pendingId === detail.id}
        />
      )}
      {refund.sheet}
    </div>
  )
}
