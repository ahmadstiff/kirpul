import { useSyncExternalStore } from 'react'

/** true bila media query cocok. Dipakai agar data khusus desktop (grafik) tidak diambil di mobile. */
export function useMediaQuery(query: string): boolean {
  return useSyncExternalStore(
    (cb) => {
      const mq = window.matchMedia(query)
      mq.addEventListener('change', cb)
      return () => mq.removeEventListener('change', cb)
    },
    () => window.matchMedia(query).matches,
    () => false,
  )
}

/** Breakpoint lg Tailwind (64rem). */
export const useIsDesktop = () => useMediaQuery('(min-width: 64rem)')
