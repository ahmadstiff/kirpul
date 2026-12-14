import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import type { CashoutRow } from '../lib/api'

/**
 * Pilihan penerima antar layar klaim (exchange, hasil klaim).
 * Disimpan di sessionStorage supaya layar sukses tetap utuh setelah reload.
 * Terikat ke satu pda: buka link lain berarti mulai dari awal.
 */
export type ClaimResult = {
  signature: string
  recipient: string
  amount: number
  symbol: string
  /** null bila diklaim ke wallet sendiri. */
  exchange: Pick<CashoutRow, 'exchangeId' | 'exchangeName' | 'tradeUrl' | 'last'> | null
}

type ClaimState = {
  pda: string | null
  /** Fragment link (#k=...) untuk kembali dari /connect tanpa menaruh kunci di query string. */
  hash: string | null
  exchange: CashoutRow | null
  result: ClaimResult | null
  chooseExchange: (pda: string, row: CashoutRow) => void
  clearExchange: (pda: string) => void
  setResult: (pda: string, result: ClaimResult) => void
  rememberLink: (pda: string, hash: string) => void
}

export const useClaimStore = create<ClaimState>()(
  persist(
    (set) => ({
      pda: null,
      hash: null,
      exchange: null,
      result: null,
      chooseExchange: (pda, row) =>
        set((s) => (s.pda === pda ? { exchange: row } : { pda, hash: null, exchange: row, result: null })),
      clearExchange: (pda) =>
        set((s) => (s.pda === pda ? { exchange: null } : { pda, hash: null, exchange: null, result: null })),
      setResult: (pda, result) =>
        set((s) => (s.pda === pda ? { result } : { pda, hash: null, result, exchange: null })),
      rememberLink: (pda, hash) =>
        set((s) => (s.pda === pda ? (s.hash === hash ? s : { hash }) : { pda, hash, exchange: null, result: null })),
    }),
    {
      name: 'kirpul-claim',
      version: 1,
      storage: createJSONStorage(() => sessionStorage),
      partialize: (s) => ({ pda: s.pda, hash: s.hash, exchange: s.exchange, result: s.result }),
    },
  ),
)

/** Exchange pilihan untuk pda ini, atau null. */
export const useChosenExchange = (pda: string | undefined) =>
  useClaimStore((s) => (pda && s.pda === pda ? s.exchange : null))

/** Hasil klaim untuk pda ini, atau null. */
export const useClaimResult = (pda: string | undefined) =>
  useClaimStore((s) => (pda && s.pda === pda ? s.result : null))
