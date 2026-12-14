import { useWallet } from '@solana/wallet-adapter-react'
import { useQuote } from '../../hooks/useQuote'
import { useTokenBalances } from '../../hooks/useTokenBalances'
import { env } from '../../lib/env'
import { fromBase, parseLocalNumber, toBase } from '../../lib/format'
import { useDraft } from '../../stores/draft'
import { amountIssue, isValidAddress } from './sendLogic'

/**
 * Nominal kiriman dari draft, dipakai layar Amount dan Review.
 * Mode link: ketikan dalam mata uang lokal, dikonversi lokal -> USDC/USDT (1:1) -> IDR.
 * Mode alamat: ketikan langsung dalam token, perkiraan IDR dari harga USDC.
 */
export function useSendAmount() {
  const d = useDraft()
  const { publicKey } = useWallet()
  const { byToken } = useTokenBalances()
  const balance = byToken[d.token]
  const isLink = d.mode === 'link'
  const quote = useQuote(isLink ? d.currency : 'USD', isLink ? d.localInput : '')

  const tokenUi = isLink ? quote.usdc : Math.floor(parseLocalNumber(d.tokenInput) * 100) / 100
  const amountBase = isLink ? quote.amountBase : toBase(tokenUi)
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
    localAmount: isLink ? quote.local : tokenUi,
    issue,
    hasRecipient,
    maxUi: fromBase(env.maxAmountBase),
    /** Nama yang tampil sebagai penerima. */
    recipientLabel: isLink ? d.recipientName.trim() : d.addressLabel.trim(),
  }
}
