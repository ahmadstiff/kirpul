import { useEffect } from 'react'
import { useLocation, useNavigate, useParams } from 'react-router'
import { useClaimLink } from '../../hooks/useClaimLink'
import { usePrices } from '../../hooks/usePrices'
import { useTransfer } from '../../hooks/useTransfer'
import { fromBase } from '../../lib/format'
import { seedMatches } from '../../lib/link'
import { statusOf } from '../../lib/program'
import { symbolOfMint, TOKENS } from '../../lib/tokens'
import { useClaimStore } from '../../stores/claim'
import { claimViewOf, type ClaimView } from './claimLogic'

export type ClaimContextView = ClaimView | 'loading' | 'error'

/**
 * Data bersama layar klaim: link dari URL, akun on-chain, status tampilan, nominal, harga rupiah.
 * Link wajib punya #k; tanpa itu tampilan 'invalid' dan akun tidak dimuat.
 */
export function useClaimContext() {
  const params = useParams()
  const { pathname, search } = useLocation()
  const navigate = useNavigate()
  const { link, hash } = useClaimLink()
  const pda = link?.pda.toBase58() ?? params.pda ?? ''
  const savedHash = useClaimStore((s) => (s.pda === pda ? s.hash : null))
  const rememberLink = useClaimStore((s) => s.rememberLink)
  // Kembali dari /connect: fragment hilang, pulihkan dari sessionStorage.
  const restoring = !link && !hash && !!savedHash

  useEffect(() => {
    if (link) rememberLink(pda, hash)
  }, [link, pda, hash, rememberLink])

  useEffect(() => {
    if (restoring && savedHash) navigate({ pathname, search, hash: savedHash }, { replace: true })
  }, [restoring, savedHash, pathname, search, navigate])
  const transfer = useTransfer(link ? pda : undefined)
  const prices = usePrices('USD')
  const account = transfer.data ?? null

  let view: ClaimContextView
  if (restoring) view = 'loading'
  else if (!link) view = 'invalid'
  else if (transfer.isPending) view = 'loading'
  else if (transfer.isError) view = 'error'
  else
    view = claimViewOf({
      linkOk: true,
      found: !!account,
      seedOk: !!account && seedMatches(link, account.claimPubkey),
      status: account ? statusOf(account) : 'open',
      expiresAt: account ? account.expiresAt.toNumber() : 0,
    })

  const symbol = symbolOfMint(account?.mint)
  const amount = account ? fromBase(account.amount.toString()) : 0
  const idrRate = prices.data?.usdcInIdr
  const rupiah = prices.isError ? null : idrRate === undefined ? undefined : amount * idrRate

  return {
    pda,
    base: `/c/${pda}`,
    hash,
    link,
    account,
    transfer,
    view,
    symbol,
    asset: TOKENS[symbol].cashoutAsset,
    amount,
    rupiah,
    expiresAt: account ? account.expiresAt.toNumber() : 0,
    recipientName: link?.recipientName.trim() ?? '',
  }
}
