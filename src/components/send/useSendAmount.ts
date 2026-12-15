import { useWallet } from '@solana/wallet-adapter-react'
import { useQuote } from '../../hooks/useQuote'
import { useTokenBalances } from '../../hooks/useTokenBalances'
import { env } from '../../lib/env'
import { fromBase, parseLocalNumber, toBase } from '../../lib/format'
import { useDraft } from '../../stores/draft'
import { amountIssue, isValidAddress, localEquivalent } from './sendLogic'

/**
 * Send amount from the draft, used by the Amount and Review screens.
 * Both modes take the amount in the token (USDC/USDT); the IDR estimate uses the USDC price.
 * Link mode: the chosen local currency is display only (equivalent value and history).
 */
export function useSendAmount() {
  const d = useDraft()
  const { publicKey } = useWallet()
  const { byToken } = useTokenBalances()
  const balance = byToken[d.token]
  const isLink = d.mode === 'link'
  const quote = useQuote(isLink ? d.currency : 'USD', '')

  const tokenUi = Math.floor(parseLocalNumber(d.tokenInput) * 100) / 100
  const amountBase = toBase(tokenUi)
  const rateIdr = quote.rateIdr
  const idr = tokenUi * rateIdr
  const issue = amountIssue({ amountBase, balanceBase: balance.base, maxBase: env.maxAmountBase })

  /** Penerima sudah diisi untuk mode yang dipilih. */
  const hasRecipient = isLink ? d.recipientName.trim().length > 0 : isValidAddress(d.address)

  return {
    draft: d,
    isLink,
    publicKey,
    balance,
    quote,
    prices: quote.prices,
    tokenUi,
    amountBase,
    rateIdr,
    idr,
    localAmount: isLink ? localEquivalent(tokenUi, quote.prices.data?.usdcInLocal ?? 0) : tokenUi,
    issue,
    hasRecipient,
    maxUi: fromBase(env.maxAmountBase),
    /** Nama yang tampil sebagai penerima. */
    recipientLabel: isLink ? d.recipientName.trim() : d.addressLabel.trim(),
  }
}
