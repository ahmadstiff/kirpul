import { Link } from 'react-router'
import type { ActivityItem } from '../../hooks/useActivity'
import { useActivity } from '../../hooks/useActivity'
import { common } from '../../i18n/common'
import { home } from '../../i18n/home'
import { formatRp, formatShortDate, formatToken } from '../../lib/format'
import { useT } from '../../lib/i18n'
import { Icon } from '../Icon'
import { TransferRow, useTimeLeft } from '../TransferRow'
import { Avatar, CoinGeckoFooter, EmptyState, ErrorState, LinkButton, LoadingList, Pill, SectionHead } from '../ui'

const sharePath = (item: ActivityItem) => `/send/share/${item.id}`

/** Kolom kanan baris menunggu: rupiah + sisa waktu. */
function WaitingRight({ item }: { item: ActivityItem }) {
  const timeLeft = useTimeLeft()
  return (
    <span className="flex flex-none flex-col items-end gap-1">
      <span className="num text-[15px] font-bold text-ink">{formatRp(item.idr)}</span>
      <Pill kind="wait">{timeLeft(item.expiresAt)}</Pill>
    </span>
  )
}

/** Kartu menunggu versi desktop, dengan tombol Link ke layar bagikan. */
function WaitingCard({ item }: { item: ActivityItem }) {
  const t = useT(home)
  const tc = useT(common)
  const timeLeft = useTimeLeft()
  const name = item.recipientName || tc('noName')
  return (
    <div className="flex items-center gap-3.5 rounded-card bg-surface px-[18px] py-4 shadow-soft">
      <Avatar name={name} />
      <span className="flex min-w-0 flex-1 flex-col gap-1">
        <span className="truncate text-[15px] font-bold">{name}</span>
        <span className="num text-[13px] text-muted">{t('sentOn', { date: formatShortDate(item.createdAt) })}</span>
      </span>
      <span className="flex flex-col items-end gap-1.5">
        <span className="num text-base font-bold">{formatRp(item.idr)}</span>
        <Pill kind="wait">{timeLeft(item.expiresAt)}</Pill>
      </span>
      <Link
        to={sharePath(item)}
        className="ml-2 flex h-10 flex-none items-center gap-1.5 rounded-full bg-fog px-4 text-sm font-bold text-ink no-underline"
      >
        <Icon name="link" size={16} />
        {t('linkBtn')}
        <span className="sr-only">{name}</span>
      </Link>
    </div>
  )
}

/** Bagian "Waiting to be claimed" dan "Latest activity". */
export function HomeLists() {
  const t = useT(home)
  const tc = useT(common)
  const activity = useActivity()
  const waiting = activity.waiting.slice(0, 2)
  const latest = activity.items.filter((i) => i.status !== 'waiting').slice(0, 3)

  if (activity.isError) {
    return (
      <div className="mt-7">
        <ErrorState onRetry={() => void activity.refetch()} />
      </div>
    )
  }

  return (
    <>
      <SectionHead
        title={t('waiting')}
        link={activity.waiting.length > 0 ? tc('seeAll') : undefined}
        to="/activity?filter=waiting"
        className="lg:mt-10"
      />
      {activity.isLoading ? (
        <LoadingList rows={1} label={t('loadingList')} />
      ) : waiting.length === 0 ? (
        <EmptyState icon="link" title={t('noWaiting')} body={t('noWaitingBody')} />
      ) : (
        <>
          <div className="flex flex-col gap-2 lg:hidden">
            {waiting.map((item) => (
              <TransferRow
                key={item.id}
                item={item}
                to={sharePath(item)}
                subtitle={formatToken(item.amountUi, item.token)}
                right={<WaitingRight item={item} />}
              />
            ))}
          </div>
          <div className="hidden gap-4 lg:grid lg:grid-cols-2">
            {waiting.map((item) => (
              <WaitingCard key={item.id} item={item} />
            ))}
          </div>
        </>
      )}

      <SectionHead
        title={t('latest')}
        link={latest.length > 0 ? tc('seeAll') : undefined}
        to="/activity"
        className="lg:mt-10"
      />
      {activity.isLoading ? (
        <LoadingList rows={3} label={t('loadingList')} />
      ) : latest.length === 0 ? (
        <EmptyState
          title={t('noActivity')}
          body={t('noActivityBody')}
          action={
            activity.items.length === 0 ? (
              <LinkButton to="/send" size="md" icon="send">
                {t('sendFirst')}
              </LinkButton>
            ) : undefined
          }
        />
      ) : (
        <div className="flex flex-col gap-2 lg:gap-2.5">
          {latest.map((item) => (
            <TransferRow key={item.id} item={item} to="/activity" />
          ))}
        </div>
      )}
      {(waiting.length > 0 || latest.length > 0) && <CoinGeckoFooter />}
    </>
  )
}
