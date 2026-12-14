import { useMemo } from 'react'
import { useNavigate } from 'react-router'
import { ClaimLayout } from '../components/claim/ClaimLayout'
import { ClaimClosed, ClaimLinkProblem, ClaimStatusPill } from '../components/claim/ClaimNotice'
import { type RankedExchange, rankExchanges } from '../components/claim/claimLogic'
import { Envelope, EnvelopeSkeleton } from '../components/claim/Envelope'
import { ExchangeList } from '../components/claim/ExchangeList'
import { useClaimContext } from '../components/claim/useClaimContext'
import { Button, CoinGeckoFooter, Sub, TopBar } from '../components/ui'
import { useCashout } from '../hooks/useCashout'
import { claimDict } from '../i18n/claim'
import { claimCashoutDict } from '../i18n/claimFlow'
import { timeAgo } from '../lib/format'
import { useT } from '../lib/i18n'
import { useChosenExchange, useClaimStore } from '../stores/claim'

/** /c/:pda/cashout. Pilih exchange Indonesia dengan rupiah terbanyak. */
export default function ClaimCashout() {
  const c = useClaimContext()
  const t = useT(claimCashoutDict)
  const tc = useT(claimDict)
  const navigate = useNavigate()
  const choose = useClaimStore((s) => s.chooseExchange)
  const chosen = useChosenExchange(c.pda)
  const cashout = useCashout(c.asset)
  const rows = useMemo(
    () => (cashout.data ? rankExchanges(cashout.data.rows, c.amount) : undefined),
    [cashout.data, c.amount],
  )

  const onChoose = (row: RankedExchange) => {
    choose(c.pda, row)
    navigate({ pathname: `${c.base}/destination`, hash: c.hash })
  }

  const top = <TopBar title={t('title')} back={`${c.base}${c.hash}`} />

  if (c.view === 'invalid' || c.view === 'notfound' || c.view === 'mismatch' || c.view === 'error') {
    return (
      <ClaimLayout logoOnMobile={false}>
        <div className="lg:max-w-[560px]">
          {top}
          <ClaimLinkProblem view={c.view} onRetry={() => void c.transfer.refetch()} />
        </div>
      </ClaimLayout>
    )
  }

  const aside =
    c.view === 'loading' || !c.link ? (
      <EnvelopeSkeleton />
    ) : (
      <Envelope
        senderName={c.link.senderName}
        origin={c.link.origin}
        recipientName={c.recipientName}
        message={c.link.message}
        amount={c.amount}
        symbol={c.symbol}
        rupiah={c.rupiah}
        status={<ClaimStatusPill view={c.view} expiresAt={c.expiresAt} />}
      />
    )

  const closed = c.view === 'claimed' || c.view === 'refunded' || c.view === 'expired' ? c.view : null
  const selected = rows?.find((r) => r.exchangeId === chosen?.exchangeId) ?? rows?.[0]

  return (
    <ClaimLayout aside={aside} logoOnMobile={false}>
      {top}
      <h1 className="m-0 mt-3.5 text-[28px] leading-[1.12] font-bold tracking-[-0.035em] lg:text-[32px]">{tc('whereTitle')}</h1>
      <Sub>{c.recipientName ? t('sortedFor', { name: c.recipientName }) : t('sortedYou')}</Sub>

      {closed ? (
        <div className="mt-5">
          <ClaimClosed view={closed} expiresAt={c.expiresAt} />
        </div>
      ) : (
        <>
          <div className="mt-5 flex flex-none items-center justify-between gap-3">
            <span className="inline-flex h-9 items-center rounded-full bg-fog px-3.5 text-sm font-bold">
              {t('pair', { token: c.symbol })}
            </span>
            {cashout.data && (
              <span className="text-xs text-muted" aria-live="polite">
                {t('updated', { ago: timeAgo(cashout.data.updatedAt) })}
              </span>
            )}
          </div>
          <div className="mt-4">
            <ExchangeList
              rows={c.view === 'loading' ? undefined : rows}
              symbol={c.symbol}
              recipientName={c.recipientName}
              isPending={cashout.isPending || c.view === 'loading'}
              isError={cashout.isError}
              onRetry={() => void cashout.refetch()}
              onChoose={onChoose}
              notListed={cashout.data?.notListed}
              selectedId={selected?.exchangeId}
            />
          </div>
        </>
      )}

      <div className="min-h-6 flex-1 lg:hidden" />
      {!closed && selected && (
        <Button className="lg:hidden" onClick={() => onChoose(selected)}>
          {t('use', { name: selected.exchangeName })}
        </Button>
      )}
      <CoinGeckoFooter className="lg:text-left" />
    </ClaimLayout>
  )
}
