import { useMemo } from 'react'
import { Link, useParams } from 'react-router'
import { ClaimLayout, StepList } from '../components/claim/ClaimLayout'
import { destinationLabel, whatsappShareUrl } from '../components/claim/claimLogic'
import { SuccessArt } from '../components/claim/SuccessArt'
import { Icon } from '../components/Icon'
import { CoinGeckoFooter, EmptyState, Skeleton } from '../components/ui'
import { usePrices } from '../hooks/usePrices'
import { claimSuccessDict } from '../i18n/claimFlow'
import { explorerTx } from '../lib/env'
import { formatRp, formatToken } from '../lib/format'
import { useT } from '../lib/i18n'
import { parseClaimLink } from '../lib/link'
import type { TokenSymbol } from '../lib/tokens'
import { useClaimResult, useClaimStore } from '../stores/claim'

const btn =
  'inline-flex h-14 w-full flex-none items-center justify-center gap-2.5 rounded-full px-[22px] text-base font-bold whitespace-nowrap no-underline'

const openAppLink =
  'inline-flex h-12 w-full items-center justify-center rounded-full text-[15px] font-bold text-ink-2 no-underline hover:bg-fog'

/** /c/:pda/success. Hasil klaim dari claim store (signature, tujuan, exchange). */
export default function ClaimSuccess() {
  const { pda = '' } = useParams()
  const t = useT(claimSuccessDict)
  const result = useClaimResult(pda)
  const savedHash = useClaimStore((s) => (s.pda === pda ? s.hash : null))
  const prices = usePrices('USD')

  // Nama pengirim dari link yang tersimpan (URL sukses tidak membawa fragment).
  const sender = useMemo(() => {
    if (!savedHash) return ''
    try {
      return parseClaimLink({ pathname: `/c/${pda}`, hash: savedHash }).senderName.trim()
    } catch {
      return ''
    }
  }, [pda, savedHash])

  if (!result) {
    return (
      <ClaimLayout>
        <div className="mt-6 lg:mx-auto lg:w-full lg:max-w-[480px]">
          <EmptyState icon="info" title={t('missingTitle')} body={t('missingBody')} />
          <Link to="/" className={`mt-2.5 ${openAppLink}`}>
            {t('openApp')}
          </Link>
        </div>
      </ClaimLayout>
    )
  }

  const symbol: TokenSymbol = result.symbol === 'USDT' ? 'USDT' : 'USDC'
  const amountText = formatToken(result.amount, symbol)
  const rate = result.exchange?.last ?? prices.data?.usdcInIdr
  const where = destinationLabel(result.exchange?.exchangeName, result.recipient)
  const ex = result.exchange

  return (
    <ClaimLayout>
      <div className="flex flex-1 flex-col lg:mx-auto lg:w-full lg:max-w-[480px] lg:flex-none">
        <SuccessArt token={symbol} />
        <h1 className="m-0 mt-[22px] text-center text-[30px] font-bold tracking-[-0.035em]">{t('title')}</h1>
        <p className="m-0 mt-2 text-center text-[15px] text-muted">
          {ex ? t('inExchange', { amount: amountText, name: where }) : t('inWallet', { amount: amountText, addr: where })}
        </p>
        <p className="num m-0 mt-1 min-h-[22px] text-center text-[15px] font-bold" aria-live="polite">
          {rate ? (
            t('worth', { rp: formatRp(result.amount * rate) })
          ) : prices.isPending ? (
            <Skeleton w={180} h={16} className="mx-auto" />
          ) : null}
        </p>
        <a
          href={explorerTx(result.signature)}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-2.5 flex items-center gap-1.5 self-center text-sm font-bold text-green-m no-underline"
        >
          {t('explorer')}
          <Icon name="ext" size={16} />
        </a>

        <StepList
          className="mt-[26px]"
          title={ex ? t('nextIn', { name: ex.exchangeName }) : t('nextWallet')}
          steps={ex ? [t('next1', { token: symbol }), t('next2')] : [t('nextW1'), t('nextW2', { token: symbol })]}
        />

        <div className="min-h-6 flex-1" />
        <div className="flex flex-col gap-2.5 lg:mt-8">
          {ex?.tradeUrl && (
            <a href={ex.tradeUrl} target="_blank" rel="noopener noreferrer" className={`${btn} bg-yel text-ink hover:bg-[#dfe838]`}>
              {t('open', { name: ex.exchangeName })}
              <Icon name="ext" size={18} />
            </a>
          )}
          <a
            href={whatsappShareUrl(t('thankText'))}
            target="_blank"
            rel="noopener noreferrer"
            className={`${btn} ${ex?.tradeUrl ? 'border border-line bg-surface hover:bg-fog' : 'bg-yel hover:bg-[#dfe838]'} text-ink`}
          >
            <Icon name="wa" size={20} stroke={2} />
            {sender ? t('thank', { name: sender }) : t('thankAnyone')}
          </a>
          <Link to="/" className={openAppLink}>
            {t('openApp')}
          </Link>
        </div>
        <CoinGeckoFooter />
      </div>
    </ClaimLayout>
  )
}
