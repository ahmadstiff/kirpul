import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'

/**
 * Status perangkat: sudah melihat Welcome, saldo disembunyikan, dan nama tampilan.
 * Disimpan di localStorage, tidak pernah dikirim ke server.
 */
type OnboardingState = {
  /** true setelah pengguna memakai salah satu tombol di Welcome atau berhasil connect. */
  seen: boolean
  hideBalance: boolean
  /** Nama tampilan pilihan pengguna. Kosong = pakai alamat wallet singkat. */
  displayName: string
  markSeen: () => void
  toggleHideBalance: () => void
  setDisplayName: (name: string) => void
}

/** Batas panjang nama tampilan, cukup untuk sapaan di header. */
export const MAX_NAME = 24

/** Rapikan nama: buang spasi berlebih dan potong ke MAX_NAME. */
export function cleanDisplayName(name: string): string {
  return name.replace(/\s+/g, ' ').trim().slice(0, MAX_NAME)
}

export const useOnboarding = create<OnboardingState>()(
  persist(
    (set) => ({
      seen: false,
      hideBalance: false,
      displayName: '',
      markSeen: () => set({ seen: true }),
      toggleHideBalance: () => set((s) => ({ hideBalance: !s.hideBalance })),
      setDisplayName: (name) => set({ displayName: cleanDisplayName(name) }),
    }),
    {
      name: 'kirpul-onboarded',
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({ seen: s.seen, hideBalance: s.hideBalance, displayName: s.displayName }),
    },
  ),
)
