import type { PublicKey } from '@solana/web3.js'
import { env } from './env'

/** Token yang bisa dikirim. Keduanya 6 desimal, sesuai batas program (mint.decimals == 6). */
export type TokenSymbol = 'USDC' | 'USDT'

export type TokenInfo = {
  symbol: TokenSymbol
  name: string
  decimals: 6
  /** null = belum tersedia di cluster ini. */
  mint: PublicKey | null
  /** id CoinGecko untuk harga. */
  coingeckoId: 'usd-coin' | 'tether'
  cashoutAsset: 'usdc' | 'usdt'
}

export const TOKENS: Record<TokenSymbol, TokenInfo> = {
  USDC: { symbol: 'USDC', name: 'USD Coin', decimals: 6, mint: env.usdcMint, coingeckoId: 'usd-coin', cashoutAsset: 'usdc' },
  USDT: { symbol: 'USDT', name: 'Tether USD', decimals: 6, mint: env.usdtMint, coingeckoId: 'tether', cashoutAsset: 'usdt' },
}

export const TOKEN_LIST: TokenInfo[] = [TOKENS.USDC, TOKENS.USDT]

export const isTokenAvailable = (s: TokenSymbol) => TOKENS[s].mint !== null

/** Cari simbol dari mint (untuk riwayat dan halaman klaim). Default USDC. */
export function symbolOfMint(mint: PublicKey | string | null | undefined): TokenSymbol {
  if (!mint) return 'USDC'
  const m = typeof mint === 'string' ? mint : mint.toBase58()
  if (env.usdtMint && env.usdtMint.toBase58() === m) return 'USDT'
  return 'USDC'
}
