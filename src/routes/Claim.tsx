import { useMemo } from 'react'
import { Link, useNavigate } from 'react-router'
import { ExchangeLogo } from '../components/Brand'
import { ClaimLayout, StepList } from '../components/claim/ClaimLayout'
import { ClaimClosed, ClaimLinkProblem, ClaimStatusPill } from '../components/claim/ClaimNotice'
import { type RankedExchange, rankExchanges } from '../components/claim/claimLogic'
import { Envelope, EnvelopeSkeleton } from '../components/claim/Envelope'
import { ExchangeList } from '../components/claim/ExchangeList'
import { useClaimContext } from '../components/claim/useClaimContext'
import { Icon } from '../components/Icon'
import { CoinGeckoFooter, LinkButton, Skeleton, Sub } from '../components/ui'
import { useCashout } from '../hooks/useCashout'
import { claimDict } from '../i18n/claim'
import { claimCashoutDict } from '../i18n/claimFlow'
import { formatRp } from '../lib/format'
import { useT } from '../lib/i18n'
import { useClaimStore } from '../stores/claim'

/** /c/:pda. Amplop kiriman untuk penerima, tanpa wallet. */
export default function Claim() {
  const c = useClaimContext()
  const t = useT(claimDict)
  const tc = useT(claimCashoutDict)
  const navigate = useNavigate()
  const choose = useClaimStore((s) => s.chooseExchange)
  const cashout = useCashout(c.asset)
  const rows = useMemo(
    () => (cashout.data ? rankExchanges(cashout.data.rows, c.amount) : undefined),
    [cashout.data, c.amount],
  )

  if (c.view === 'invalid' || c.view === 'notfound' || c.view === 'mismatch' || c.view === 'error') {
    return (
      <ClaimLayout>
        <div className="lg:max-w-[560px]">
          <ClaimLinkProblem view={c.view} onRetry={() => void c.transfer.refetch()} />
        </div>
      </ClaimLayout>
    )
  }

  if (c.view === 'loading' || !c.link) {
    return (
      <ClaimLayout aside={<EnvelopeSkeleton />} asideOnMobile>
        <div role="status" aria-label={t('loading')} className="mt-3 lg:mt-0">
          <Skeleton h={64} className="rounded-row!" />
          <Skeleton h={56} className="mt-6 rounded-full! lg:hidden" />
        </div>
      </ClaimLayout>
    )
  }

  const link = c.link
  const toCashout = { pathname: `${c.base}/cashout`, hash: c.hash }
  const toWallet = { pathname: `${c.base}/destination`, search: '?mode=wallet', hash: c.hash }
  const onChoose = (row: RankedExchange) => {
    choose(c.pda, row)
    navigate({ pathname: `${c.base}/destination`, hash: c.hash })
  }

  const envelope = (
    <Envelope
      senderName={link.senderName}
      origin={link.origin}
      recipientName={c.recipientName}
      message={link.message}
      amount={c.amount}
      symbol={c.symbol}
      rupiah={c.rupiah}
      status={<ClaimStatusPill view={c.view} expiresAt={c.expiresAt} />}
    />
  )

  const actions = (
    <div className="flex flex-col gap-2.5">
      <LinkButton to={toCashout}>{t('cashOut')}</LinkButton>
      <LinkButton to={toWallet} kind="white" icon="wallet">
        {t('toWallet')}
      </LinkButton>
      <p className="m-0 mt-1 text-center text-[13px] font-semibold text-ink-2">{t('noFees')}</p>
    </div>
  )

  const how = <StepList title={t('howTitle')} steps={[t('how1'), t('how2'), t('how3')]} />

  if (c.view !== 'waiting') {
    return (
      <ClaimLayout aside={envelope} asideOnMobile>
        <div className="mt-4 lg:mt-0">
          <ClaimClosed view={c.view} expiresAt={c.expiresAt} />
        </div>
        <div className="flex-1" />
        <CoinGeckoFooter className="lg:text-left" />
      </ClaimLayout>
    )
  }

  const best = rows?.[0]

  return (
    <ClaimLayout
      asideOnMobile
      aside={
        <>
          {envelope}
          <div className="mt-6 hidden lg:block">{actions}</div>
        </>
      }
    >
      {/* Mobile: kartu tempat cair terbaik, cara kerja, tombol. */}
      <div className="flex flex-1 flex-col lg:hidden">
        {cashout.isPending ? (
          <Skeleton h={64} className="mt-3 rounded-row!" />
        ) : best ? (
          <Link
            to={toCashout}
            className="mt-3 flex flex-none items-center gap-3 rounded-row bg-surface px-3.5 py-3 text-ink no-underline shadow-soft"
          >
            <ExchangeLogo id={best.exchangeId} name={best.exchangeName} size={40} />
            <span className="flex min-w-0 flex-1 flex-col gap-[3px]">
              <span className="text-xs text-muted">{t('bestToday')}</span>
              <span className="num truncate text-[15px] font-bold">
                {best.exchangeName} · {t('perToken', { rp: formatRp(best.last), token: c.symbol })}
              </span>
            </span>
            <span className="text-muted">
              <Icon name="chev" size={20} />
            </span>
          </Link>
        ) : null}
        <div className="mt-3">{how}</div>
        <div className="min-h-6 flex-1" />
        {actions}
      </div>

      {/* Desktop: daftar exchange di kolom kanan. */}
      <section className="hidden lg:block">
        <h1 className="m-0 text-[32px] font-bold tracking-[-0.04em]">{t('whereTitle')}</h1>
        <Sub>{c.recipientName ? tc('sortedFor', { name: c.recipientName }) : tc('sortedYou')}</Sub>
        <p className="m-0 mt-5 inline-flex h-9 items-center gap-1.5 rounded-full bg-fog px-3.5 text-sm font-bold">
          {tc('pair', { token: c.symbol })}
        </p>
        <div className="mt-4">
          <ExchangeList
            rows={rows}
            symbol={c.symbol}
            recipientName={c.recipientName}
            isPending={cashout.isPending}
            isError={cashout.isError}
            onRetry={() => void cashout.refetch()}
            onChoose={onChoose}
            notListed={cashout.data?.notListed}
          />
        </div>
        <div className="mt-6 max-w-[440px]">{how}</div>
      </section>

      <CoinGeckoFooter className="lg:text-left" />
    </ClaimLayout>
  )
}
