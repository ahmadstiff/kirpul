import { Navigate, useNavigate } from 'react-router'
import { Icon } from '../components/Icon'
import { amountWidthCh, baseToInput, maxLocalFor, sanitizeAmountInput } from '../components/send/sendLogic'
import { ConnectPrompt } from '../components/send/SendParts'
import { useSendAmount } from '../components/send/useSendAmount'
import { TokenSelect } from '../components/TokenSelect'
import { Button, CoinGeckoFooter, cx, ErrorState, Skeleton, TopBar } from '../components/ui'
import { common } from '../i18n/common'
import { sendConfirmDict, sendDict } from '../i18n/send'
import { formatAmount, formatPct, formatRp, formatToken, shortAddress } from '../lib/format'
import { env } from '../lib/env'
import { useT } from '../lib/i18n'

/** Langkah 3: nominal. Mode link dalam mata uang lokal, mode alamat langsung dalam token. */
export default function SendAmount() {
  const t = useT(sendConfirmDict)
  const ts = useT(sendDict)
  const tc = useT(common)
  const navigate = useNavigate()
  const a = useSendAmount()
  const { draft: d, isLink, balance, quote, prices } = a
  const back = isLink ? '/send/recipient' : '/send/address'

  if (!a.hasRecipient) return <Navigate to={back} replace />

  const name = a.recipientLabel || (isLink ? tc('noName') : shortAddress(d.address))
  const input = isLink ? d.localInput : d.tokenInput
  const unit = isLink ? d.currency : d.token
  const pricesReady = !!prices.data
  const delta = quote.deltaPct

  const setInput = (raw: string) => {
    const v = sanitizeAmountInput(raw, 2)
    d.set(isLink ? { localInput: v } : { tokenInput: v })
  }

  const setMax = () => {
    const capBase = balance.base < env.maxAmountBase ? balance.base : env.maxAmountBase
    // Bulatkan ke bawah 2 desimal (0.01 token = 10_000 base unit).
    const cap2 = (capBase / 10_000n) * 10_000n
    if (isLink) {
      const local = maxLocalFor(Number(cap2) / 1e6, prices.data?.usdcInLocal ?? 0)
      d.set({ localInput: local > 0 ? String(local) : '' })
    } else {
      d.set({ tokenInput: cap2 > 0n ? baseToInput(cap2) : '' })
    }
  }

  const error =
    a.issue === 'insufficient' && !balance.isLoading
      ? t('errInsufficient', { token: d.token, n: formatAmount(balance.ui) })
      : a.issue === 'tooLarge'
        ? t('errTooLarge', { n: formatToken(a.maxUi, d.token) })
        : null
  const canContinue = !!a.publicKey && (pricesReady || !isLink) && a.issue === null && !balance.isLoading

  return (
    <form
      className="flex flex-1 flex-col"
      noValidate
      onSubmit={(e) => {
        e.preventDefault()
        if (canContinue) navigate('/send/review')
      }}
    >
      <TopBar title={t('enterAmount')} back={back} />

      <button
        type="button"
        onClick={() => navigate(back)}
        className="mt-1.5 flex h-10 flex-none items-center gap-2 self-center rounded-full border-0 bg-ink py-0 pr-3 pl-1 text-white"
      >
        <span className="inline-flex size-8 items-center justify-center rounded-full bg-yel text-xs font-bold text-ink" aria-hidden="true">
          {(name.trim()[0] ?? '?').toUpperCase()}
        </span>
        <span className="max-w-40 truncate text-sm font-bold">{t('toName', { name })}</span>
        <span className="text-xs text-mint">{isLink ? ts('modeLink') : ts('modeAddress')}</span>
      </button>

      {!a.publicKey && <ConnectPrompt next="/send/amount" />}

      <div className="mt-[22px] flex-none text-center">
        <label htmlFor="amount" className="sr-only">
          {isLink ? t('amountIn', { cur: d.currency }) : t('amountToken', { token: d.token })}
        </label>
        <div className="flex items-baseline justify-center gap-2">
          <input
            id="amount"
            inputMode="decimal"
            autoComplete="off"
            autoFocus
            placeholder="0"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            aria-invalid={!!error}
            aria-describedby="amount-help"
            style={{ width: `${amountWidthCh(input)}ch` }}
            className="num max-w-[70vw] min-w-[1ch] border-0 bg-transparent p-0 text-center text-[56px] leading-[1.05] font-bold tracking-[-0.045em] text-ink outline-none placeholder:text-ink/25"
          />
          <span className="text-xl font-bold text-muted">{unit}</span>
        </div>

        <div id="amount-help" className="mt-2.5 flex flex-col items-center gap-2" aria-live="polite">
          {isLink && (
            <span className="num text-sm font-semibold text-ink-2">
              {pricesReady ? t('youSend', { amount: formatToken(a.tokenUi, d.token) }) : <Skeleton w={120} h={14} />}
            </span>
          )}
          <span className="flex items-center gap-2.5">
            <TokenSelect value={d.token} onChange={(token) => d.set({ token })} />
            {balance.isLoading ? (
              <Skeleton w={110} h={14} />
            ) : (
              <span className="num text-[13px] font-semibold text-muted">
                {t('balance', { n: `${formatAmount(balance.ui)} ${d.token}` })}
              </span>
            )}
            <button
              type="button"
              onClick={setMax}
              disabled={balance.isLoading || balance.base === 0n || (isLink && !pricesReady)}
              className="h-[26px] rounded-full border-0 bg-yel px-2.5 text-xs font-bold text-ink shadow-soft disabled:opacity-50"
            >
              {t('max')}
            </button>
          </span>
          {error && (
            <span role="alert" className="text-[13px] font-semibold text-neg">
              {error}
            </span>
          )}
        </div>
      </div>

      <div className="mt-[18px] flex flex-none items-center justify-between gap-3 rounded-[20px] bg-surface px-4 py-3.5 shadow-soft">
        <span className="flex min-w-0 flex-col gap-0.5">
          <span className="truncate text-xs text-muted">{t('receives', { name })}</span>
          {pricesReady ? (
            <span className="num text-xl font-bold tracking-[-0.02em]" aria-live="polite">
              {formatRp(a.idr)}
            </span>
          ) : (
            <Skeleton w={130} h={24} />
          )}
        </span>
        <span className="flex flex-col items-end gap-1.5">
          {pricesReady ? (
            <span className="num text-xs font-semibold text-ink-2">{t('rate', { token: d.token, rp: formatRp(a.rateIdr) })}</span>
          ) : (
            <Skeleton w={110} h={12} />
          )}
          {delta !== null && (
            <span
              className={cx(
                'inline-flex h-6 items-center gap-1 rounded-full px-2 text-[11px] font-bold whitespace-nowrap',
                delta > 0 ? 'bg-mint-soft text-pos' : delta < 0 ? 'bg-amb-bg text-amb' : 'bg-fog text-ink-2',
              )}
            >
              <Icon name="trend" size={13} className={cx(delta < 0 && '-scale-y-100')} />
              {delta > 0
                ? t('aboveAvg', { pct: formatPct(delta) })
                : delta < 0
                  ? t('belowAvg', { pct: formatPct(delta) })
                  : t('atAvg')}
            </span>
          )}
        </span>
      </div>

      {prices.isError && (
        <div className="mt-3">
          <ErrorState message={t('errPrices')} onRetry={() => prices.refetch()} />
        </div>
      )}

      <div className="min-h-8 flex-1" />
      <Button type="submit" disabled={!canContinue}>
        {tc('continue')}
      </Button>
      <CoinGeckoFooter className="mt-2.5" />
    </form>
  )
}
