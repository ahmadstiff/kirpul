import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'

/** Data lokal pengirim per PDA (kontrak). Link memuat seed klaim, jadi hanya di perangkat pengirim. */
export type SentEntry = {
  link: string
  currency: string
  localAmount: number
  idrEstimate: number
  recipientName: string
  createdAt: number // ms
  /** Default USDC untuk entri lama. */
  token?: 'USDC' | 'USDT'
  /** link = escrow dengan link klaim (key = PDA). direct = kirim langsung ke alamat (key = signature). */
  kind?: 'link' | 'direct'
  toAddress?: string
  signature?: string
  amountUi?: number
  /** Unix detik, batas klaim (mode link). */
  expiresAt?: number
  /** Nama pengirim terakhir, untuk mengisi otomatis kiriman berikutnya. */
  senderName?: string
}

type SentState = {
  byPda: Record<string, SentEntry>
  add: (pda: string, entry: SentEntry) => void
  remove: (pda: string) => void
  clear: () => void
}

export const useSentStore = create<SentState>()(
  persist(
    (set) => ({
      byPda: {},
      add: (pda, entry) => set((s) => ({ byPda: { ...s.byPda, [pda]: entry } })),
      remove: (pda) =>
        set((s) => {
          const next = { ...s.byPda }
          delete next[pda]
          return { byPda: next }
        }),
      clear: () => set({ byPda: {} }),
    }),
    {
      name: 'kirpul-sent',
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({ byPda: s.byPda }),
    },
  ),
)

export const useSentEntry = (pda: string | undefined) =>
  useSentStore((s) => (pda ? s.byPda[pda] : undefined))
