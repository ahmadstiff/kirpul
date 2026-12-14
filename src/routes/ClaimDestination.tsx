import { useWallet } from '@solana/wallet-adapter-react'
import { useCallback, useId, useState } from 'react'
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router'
import { TokenIcon } from '../components/Brand'
import { ClaimLayout, StepList } from '../components/claim/ClaimLayout'
import { ClaimClosed, ClaimLinkProblem, ClaimStatusPill } from '../components/claim/ClaimNotice'
import { FINAL_CLAIM_ERRORS, parseSolanaAddress } from '../components/claim/claimLogic'
import { Envelope, EnvelopeSkeleton } from '../components/claim/Envelope'
import { QrScanSheet } from '../components/claim/QrScanSheet'
import { useClaimContext } from '../components/claim/useClaimContext'
import { Icon } from '../components/Icon'
import { TxProgress } from '../components/TxProgress'
import { Button, CoinGeckoFooter, cx, LinkButton, Seg, Skeleton, TopBar } from '../components/ui'
import { useClaim } from '../hooks/useClaim'
import { claimDestDict } from '../i18n/claimFlow'
import { claimErrorDict } from '../i18n/claimErrors'
import { formatToken, shortAddress } from '../lib/format'
import { useT } from '../lib/i18n'
import { useChosenExchange, useClaimStore } from '../stores/claim'

type Mode = 'exchange' | 'wallet'

/** /c/:pda/destination. Alamat deposit exchange atau wallet sendiri, lalu klaim lewat relayer. */
export default function ClaimDestination() {
  const c = useClaimContext()
  const t = useT(claimDestDict)
  const te = useT(claimErrorDict)
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const [params] = useSearchParams()
  const mode: Mode = params.get('mode') === 'wallet' ? 'wallet' : 'exchange'
  const exchange = useChosenExchange(c.pda)
  const setResult = useClaimStore((s) => s.setResult)
  const { publicKey } = useWallet()
  const claim = useClaim()
  const [address, setAddress] = useState('')
  const [touched, setTouched] = useState(false)
  const [scanning, setScanning] = useState(false)
  const inputId = useId()
  const errId = useId()

  const recipient = parseSolanaAddress(address)
  const showInvalid = touched && address.trim() !== '' && !recipient

  const setMode = (m: Mode) =>
    navigate({ pathname, search: m === 'wallet' ? '?mode=wallet' : '', hash: c.hash }, { replace: true })

  const closeScan = useCallback(() => setScanning(false), [])
  const onScan = useCallback((addr: string) => {
    setAddress(addr)
    setTouched(true)
    setScanning(false)
  }, [])

  const successPath = `${c.base}/success`
  const goSuccess = () => navigate(successPath)

  const submit = () => {
    if (!recipient || !c.link || !c.account || c.view !== 'waiting') return
    claim.mutate(
      { link: c.link, transfer: c.account, recipient },
      {
        onSuccess: (out) =>
          setResult(c.pda, {
            signature: out.signature,
            recipient: out.recipient,
            amount: c.amount,
            symbol: c.symbol,
            exchange:
              mode === 'exchange' && exchange
                ? {
                    exchangeId: exchange.exchangeId,
                    exchangeName: exchange.exchangeName,
                    tradeUrl: exchange.tradeUrl,
                    last: exchange.last,
                  }
                : null,
          }),
      },
    )
  }

  const backTo = mode === 'exchange' ? `${c.base}/cashout${c.hash}` : `${c.base}${c.hash}`
  const top = <TopBar title={t('topTitle')} back={backTo} />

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

  const link = c.link
  const loading = c.view === 'loading' || !link
  const aside = loading ? (
    <EnvelopeSkeleton />
  ) : (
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

  // Setelah klaim sukses akun berubah jadi "claimed"; formulir tetap tampil di balik lembar sukses.
  const closed =
    claim.tx.stage === 'idle' && (c.view === 'claimed' || c.view === 'refunded' || c.view === 'expired')
      ? c.view
      : null

  const amountText = loading ? '' : formatToken(c.amount, c.symbol)
  const label =
    mode === 'wallet'
      ? t('labelWallet')
      : exchange
        ? t('labelExchange', { name: exchange.exchangeName, token: c.symbol })
        : t('labelExchangeAny', { token: c.symbol })

  const errorTitle = claim.errorCode ? te(claim.errorCode) : undefined
  const canRetry = !!claim.errorCode && !FINAL_CLAIM_ERRORS.has(claim.errorCode)

  return (
    <ClaimLayout aside={aside} logoOnMobile={false}>
      <div className="flex flex-1 flex-col lg:max-w-[480px]">
        {top}
        <h1 className="m-0 mt-3.5 text-[28px] leading-[1.12] font-bold tracking-[-0.035em] lg:text-[32px]">{t('title')}</h1>

        {closed ? (
          <div className="mt-5 flex flex-col gap-4">
            <ClaimClosed view={closed} expiresAt={c.expiresAt} />
            <LinkButton to={{ pathname: c.base, hash: c.hash }} kind="white">
              {t('backToClaim')}
            </LinkButton>
          </div>
        ) : (
          <>
            <Seg
              className="mt-[18px]"
              label={t('modes')}
              value={mode}
              onChange={setMode}
              items={[
                { value: 'exchange', label: t('modeExchange') },
                { value: 'wallet', label: t('modeWallet') },
              ]}
            />

            <div className="mt-[18px] flex flex-none flex-col gap-2">
              <label htmlFor={inputId} className="text-[13px] font-bold text-ink-2">
                {label}
              </label>
              <div className="flex items-center gap-2.5">
                <div
                  className={cx(
                    'flex h-[60px] min-w-0 flex-1 items-center rounded-row border bg-surface px-[18px] focus-within:border-ink',
                    showInvalid ? 'border-neg' : 'border-line',
                  )}
                >
                  <input
                    id={inputId}
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    onBlur={() => setTouched(true)}
                    placeholder={t('placeholder')}
                    autoComplete="off"
                    autoCapitalize="off"
                    autoCorrect="off"
                    spellCheck={false}
                    inputMode="text"
                    aria-invalid={showInvalid || undefined}
                    aria-describedby={showInvalid ? errId : undefined}
                    className="h-full min-w-0 flex-1 border-0 bg-transparent font-mono text-sm text-ink outline-none placeholder:font-sans placeholder:text-muted"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => setScanning(true)}
                  aria-label={t('scan')}
                  className="inline-flex size-[60px] flex-none items-center justify-center rounded-row border border-line bg-surface text-ink"
                >
                  <Icon name="scan" size={22} />
                </button>
              </div>
              {showInvalid && (
                <p id={errId} role="alert" className="m-0 text-[13px] text-neg">
                  {t('invalid')}
                </p>
              )}
            </div>

            {mode === 'exchange' ? (
              <>
                <StepList
                  className="mt-4"
                  title={exchange ? t('findIn', { name: exchange.exchangeName }) : t('findAny')}
                  steps={[t('find1'), t('find2', { token: c.symbol }), t('find3')]}
                />
                {!exchange && (
                  <Link
                    to={{ pathname: `${c.base}/cashout`, hash: c.hash }}
                    className="mt-3 self-start text-sm font-semibold text-green-m no-underline"
                  >
                    {t('pickExchange')}
                  </Link>
                )}
              </>
            ) : (
              <WalletHelper
                connected={publicKey?.toBase58() ?? null}
                onUse={(addr) => {
                  setAddress(addr)
                  setTouched(true)
                }}
                connectNext={`${c.base}/destination?mode=wallet`}
              />
            )}

            <p className="m-0 mt-3 flex-none rounded-2xl bg-amb-bg px-3.5 py-3 text-[13px] leading-[1.45] text-amb">
              {mode === 'exchange' ? t('networkWarn') : t('networkWarnWallet')}
            </p>

            <div className="min-h-6 flex-1" />
            {loading ? (
              <Skeleton h={56} className="rounded-full!" />
            ) : (
              <Button
                disabled={!recipient || c.view !== 'waiting'}
                loading={claim.isPending}
                onClick={() => {
                  setTouched(true)
                  submit()
                }}
              >
                {!claim.isPending && <TokenIcon token={c.symbol} size={20} />}
                {t('claim', { amount: amountText })}
              </Button>
            )}
            <p className="m-0 mt-3 text-center text-xs text-muted">{t('fee')}</p>
          </>
        )}
        <CoinGeckoFooter className="lg:text-left" />
      </div>

      {scanning && <QrScanSheet onClose={closeScan} onResult={onScan} />}

      <TxProgress
        tx={claim.tx}
        noWallet
        titles={{
          success: t('titleSuccess'),
          ...(errorTitle ? { failed: errorTitle, expired: errorTitle } : {}),
        }}
        onRetry={canRetry ? submit : undefined}
        onClose={() => {
          if (claim.tx.stage === 'success') goSuccess()
          else claim.resetTx()
        }}
        success={<Button onClick={goSuccess}>{t('seeResult')}</Button>}
      />
    </ClaimLayout>
  )
}

/** Mode wallet: isi dari wallet yang terhubung, atau ajakan menghubungkan wallet. */
function WalletHelper({
  connected,
  onUse,
  connectNext,
}: {
  connected: string | null
  onUse: (addr: string) => void
  connectNext: string
}) {
  const t = useT(claimDestDict)
  if (connected) {
    return (
      <div className="mt-4 flex flex-col gap-2">
        <Button kind="white" icon="wallet" onClick={() => onUse(connected)}>
          {t('useConnected')}
        </Button>
        <p className="m-0 text-center font-mono text-xs text-muted">
          {t('connected', { addr: shortAddress(connected) })}
        </p>
      </div>
    )
  }
  return (
    <div className="mt-4 flex flex-col gap-2">
      <LinkButton to={`/connect?next=${encodeURIComponent(connectNext)}`} kind="white" icon="wallet">
        {t('connect')}
      </LinkButton>
      <p className="m-0 text-center text-xs text-muted">{t('noWallet')}</p>
    </div>
  )
}
