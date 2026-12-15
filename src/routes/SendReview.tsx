import { useWallet } from '@solana/wallet-adapter-react'
import { useMemo } from 'react'
import { Navigate, useNavigate } from 'react-router'
import { TokenIcon } from '../components/Brand'
import { ConnectPrompt, SummaryRow } from '../components/send/SendParts'
import { useSendAmount } from '../components/send/useSendAmount'
import { TxProgress } from '../components/TxProgress'
import { Avatar, Button, Chips, CoinGeckoFooter, ErrorState, TopBar } from '../components/ui'
import { type CreateTransferVars, useCreateTransfer } from '../hooks/useCreateTransfer'
import { type DirectTransferVars, useDirectTransfer } from '../hooks/useDirectTransfer'
import { common } from '../i18n/common'
import { sendConfirmDict, sendDict } from '../i18n/send'
import { formatAmount, formatLocal, formatRp, formatToken, shortAddress } from '../lib/format'
import { useLang, useT } from '../lib/i18n'
import { EXPIRY_OPTIONS, originName, useDraft } from '../stores/draft'

/** Langkah 4: ringkasan lalu kirim. Mode link: create_transfer ke escrow. Mode alamat: transfer SPL langsung. */
export default function SendReview() {
  const t = useT(sendConfirmDict)
  const ts = useT(sendDict)
  const tc = useT(common)
  const lang = useLang((s) => s.lang)
  const navigate = useNavigate()
  const { wallet } = useWallet()
  const a = useSendAmount()
  const { draft: d, isLink, prices } = a
  const reset = useDraft((s) => s.reset)
  const link = useCreateTransfer()
  const direct = useDirectTransfer()
  const m = isLink ? link : direct

  const linkVars: CreateTransferVars = useMemo(
    () => ({
      token: d.token,
      amountBase: a.amountBase,
      expiresInDays: d.expiresInDays,
      currency: d.currency,
      localAmount: a.localAmount,
      idrEstimate: a.idr,
      recipientName: d.recipientName.trim(),
      senderName: d.senderName.trim(),
      origin: originName(d.currency, lang),
      message: d.message.trim() || undefined,
    }),
    [d.token, a.amountBase, d.expiresInDays, d.currency, a.localAmount, a.idr, d.recipientName, d.senderName, lang, d.message],
  )
  const directVars: DirectTransferVars = useMemo(
    () => ({
      token: d.token,
      recipient: d.address.trim(),
      amountBase: a.amountBase,
      idrEstimate: a.idr,
      recipientName: d.addressLabel.trim() || undefined,
    }),
    [d.token, d.address, a.amountBase, a.idr, d.addressLabel],
  )

  const busy = m.tx.stage !== 'idle'
  // Jangan alihkan saat lembar transaksi terbuka (draft bisa berubah setelah sukses).
  if (!busy && !a.hasRecipient) return <Navigate to={isLink ? '/send/recipient' : '/send/address'} replace />
  if (!busy && a.amountBase <= 0n) return <Navigate to="/send/amount" replace />

  const send = () => (isLink ? link.mutate(linkVars) : direct.mutate(directVars))
  const name = a.recipientLabel || (isLink ? tc('noName') : shortAddress(d.address))
  const amountText = formatToken(a.tokenUi, d.token)
  // Mode alamat tidak butuh kurs untuk mengirim, hanya untuk perkiraan rupiah.
  const blocked = !a.publicKey || a.issue !== null || (isLink && !prices.data) || a.balance.isLoading
  const rp = (v: number) => (prices.data ? formatRp(v) : '-')
  const issueText =
    a.issue === 'insufficient' && !a.balance.isLoading
      ? t('errInsufficient', { token: d.token, n: formatAmount(a.balance.ui) })
      : a.issue === 'tooLarge'
        ? t('errTooLarge', { n: formatToken(a.maxUi, d.token) })
        : null

  const pda = link.data?.pda
  // Setelah sukses, selalu lanjut ke layar berikutnya supaya kiriman tidak terulang dari layar ini.
  const finish = () => {
    if (isLink) {
      if (pda) navigate(`/send/share/${pda}`)
    } else {
      navigate('/')
      reset()
    }
  }
  const onClose = () => (m.tx.stage === 'success' ? finish() : m.resetTx())
  const success = (
    <Button icon={isLink ? 'share' : undefined} onClick={finish}>
      {isLink ? t('shareLink') : tc('done')}
    </Button>
  )

  return (
    <div className="flex flex-1 flex-col">
      <TopBar title={t('review')} back="/send/amount" />

      <div className="mt-3.5 flex-none text-center">
        <div className="flex justify-center">
          <TokenIcon token={d.token} size={56} />
        </div>
        <span className="num mt-3 block text-[36px] font-bold tracking-[-0.04em]" aria-live="polite">
          {amountText}
        </span>
        <span className="num mt-1 block text-[15px] text-muted">
          {t('receives', { name })} {rp(a.idr)}
        </span>
      </div>

      {!a.publicKey && <ConnectPrompt next="/send/review" />}

      <dl className="m-0 mt-[22px] flex-none rounded-card bg-surface px-[18px] py-1 shadow-soft">
        <SummaryRow label={t('to')}>
          {isLink ? (
            <>
              <Avatar name={name} size={24} tone="yel" />
              <span className="truncate">{name}</span>
            </>
          ) : (
            <span className="flex min-w-0 flex-col items-end">
              {a.recipientLabel && <span className="truncate">{a.recipientLabel}</span>}
              <span className="font-mono text-xs font-medium text-muted">{shortAddress(d.address, 6, 6)}</span>
            </span>
          )}
        </SummaryRow>
        <SummaryRow label={t('sendAs')}>{isLink ? ts('modeLink') : ts('modeAddress')}</SummaryRow>
        <SummaryRow label={t('token')}>
          <TokenIcon token={d.token} size={18} />
          {t('tokenOn', { token: d.token })}
        </SummaryRow>
        {isLink && <SummaryRow label={t('worthIn', { cur: d.currency })}>≈ {formatLocal(a.localAmount, d.currency)}</SummaryRow>}
        <SummaryRow label={t('rupiah')}>{rp(a.idr)}</SummaryRow>
        <SummaryRow label={t('rateRow')}>
          <span className="num">{t('rate', { token: d.token, rp: rp(a.rateIdr) })}</span>
        </SummaryRow>
        <SummaryRow label={t('networkFee')}>{t('networkFeeValue')}</SummaryRow>
        {isLink && (
          <SummaryRow label={t('claimFee')}>
            <span className="text-pos">{t('claimFeePaid')}</span>
          </SummaryRow>
        )}
        <SummaryRow label={t('kirpulFee')} last>
          <span className="text-pos">{t('free')}</span>
        </SummaryRow>
      </dl>

      {isLink && (
        <div className="mt-[22px] flex flex-none flex-col gap-2.5">
          <span className="text-[13px] font-bold text-ink-2">{t('expiresIn')}</span>
          <Chips
            label={t('expiresIn')}
            value={String(d.expiresInDays)}
            onChange={(v) => d.set({ expiresInDays: Number(v) as (typeof EXPIRY_OPTIONS)[number] })}
            items={EXPIRY_OPTIONS.map((n) => ({ value: String(n), label: n === 1 ? t('day') : t('days', { n }) }))}
          />
          <span className="text-xs text-muted">{t('expiryNote')}</span>
        </div>
      )}

      {issueText && (
        <div className="mt-4">
          <ErrorState message={issueText} />
        </div>
      )}
      {prices.isError && (
        <div className="mt-4">
          <ErrorState message={t('errPrices')} onRetry={() => prices.refetch()} />
        </div>
      )}

      <div className="min-h-8 flex-1" />
      <Button icon="send" onClick={send} disabled={blocked} loading={busy && m.tx.stage !== 'success'}>
        {t('sendCta', { amount: amountText })}
      </Button>
      <p className="m-0 mt-3 flex-none text-center text-xs text-muted">
        {t('demoLimit', {
          n: formatToken(a.maxUi, d.token),
          addr: a.publicKey ? shortAddress(a.publicKey.toBase58()) : '…',
        })}
      </p>
      <CoinGeckoFooter className="mt-1.5" />

      <TxProgress
        tx={m.tx}
        walletName={wallet?.adapter.name}
        onRetry={send}
        onClose={onClose}
        success={success}
        titles={{ success: isLink ? t('linkReady') : t('moneySent') }}
      />
    </div>
  )
}
