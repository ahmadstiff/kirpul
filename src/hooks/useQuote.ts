import { parseLocalNumber, toBase } from '../lib/format'
import type { Currency } from '../lib/queryKeys'
import { useChart } from './useChart'
import { usePrices } from './usePrices'

/** Hitung perkiraan: lokal -> USDC -> IDR, plus posisi kurs terhadap rata-rata 30 hari. */
export function useQuote(currency: Currency, localInput: string) {
  const prices = usePrices(currency)
  const chart = useChart()
  const local = parseLocalNumber(localInput)
  const p = prices.data
  const usdc = p && p.usdcInLocal > 0 ? local / p.usdcInLocal : 0
  const usdcRounded = Math.floor(usdc * 100) / 100 // 2 desimal untuk tampilan dan transaksi
  return {
    prices,
    chart,
    local,
    usdc: usdcRounded,
    amountBase: toBase(usdcRounded),
    idr: p ? usdcRounded * p.usdcInIdr : 0,
    rateIdr: p?.usdcInIdr ?? 0,
    deltaPct: chart.data?.deltaPct ?? null,
  }
}
