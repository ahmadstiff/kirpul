/**
 * Query keys sesuai kontrak. Selalu pakai string base58 untuk pubkey agar key stabil.
 * staleTime per key ada di `queryOptionsDefaults` di bawah.
 */
export type Currency = 'HKD' | 'TWD' | 'MYR' | 'SGD' | 'KRW' | 'SAR' | 'USD'
export type CashoutAsset = 'usdc' | 'usdt'

export const queryKeys = {
  prices: (currency: Currency) => ['prices', currency] as const,
  chart: () => ['chart', 'idr', 30] as const,
  cashout: (asset: CashoutAsset) => ['cashout', asset] as const,
  balance: (owner: string, mint: string) => ['balance', owner, mint] as const,
  transfers: (sender: string) => ['transfers', sender] as const,
  transfer: (pda: string) => ['transfer', pda] as const,
  portfolio: (owner: string) => ['portfolio', owner] as const,
}

export const STALE = {
  prices: 60_000,
  chart: 3_600_000,
  cashout: 300_000,
  balance: 0,
  transfers: 30_000,
  transfer: 10_000,
  portfolio: 30_000,
} as const
