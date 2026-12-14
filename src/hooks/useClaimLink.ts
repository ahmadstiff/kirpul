import { useMemo } from 'react'
import { useLocation } from 'react-router'
import { type ClaimLink, parseClaimLink } from '../lib/link'

/** Parse link klaim dari URL saat ini. Hash ikut dibawa saat pindah layar di alur klaim. */
export function useClaimLink(): { link: ClaimLink | null; error: string | null; hash: string } {
  const { pathname, hash } = useLocation()
  return useMemo(() => {
    try {
      return { link: parseClaimLink({ pathname, hash }), error: null, hash }
    } catch (e) {
      return { link: null, error: (e as Error).message, hash }
    }
  }, [pathname, hash])
}
