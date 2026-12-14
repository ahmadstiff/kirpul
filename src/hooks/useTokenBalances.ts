import { useWallet } from '@solana/wallet-adapter-react'
import { TOKENS, type TokenSymbol } from '../lib/tokens'
import { useBalance } from './useBalance'

export type TokenBalance = { ui: number; base: bigint; isLoading: boolean; available: boolean }

/** Saldo USDC dan USDT wallet yang terhubung. Token tanpa mint di cluster ini: available=false. */
export function useTokenBalances() {
  const { publicKey } = useWallet()
  const usdc = useBalance(publicKey, TOKENS.USDC.mint)
  const usdt = useBalance(publicKey, TOKENS.USDT.mint)
  const pick = (q: typeof usdc, s: TokenSymbol): TokenBalance => ({
    ui: q.data?.ui ?? 0,
    base: q.data?.base ?? 0n,
    isLoading: !!publicKey && !!TOKENS[s].mint && q.isLoading,
    available: !!TOKENS[s].mint,
  })
  const byToken: Record<TokenSymbol, TokenBalance> = { USDC: pick(usdc, 'USDC'), USDT: pick(usdt, 'USDT') }
  return {
    byToken,
    /** Total dalam USD (stablecoin dihitung 1:1). */
    totalUsd: byToken.USDC.ui + byToken.USDT.ui,
    isLoading: byToken.USDC.isLoading || byToken.USDT.isLoading,
    isError: usdc.isError || usdt.isError,
    refetch: () => Promise.all([usdc.refetch(), usdt.refetch()]),
  }
}
