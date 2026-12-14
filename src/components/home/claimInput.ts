import { parseClaimLink } from '../../lib/link'

const BASE = 'https://kirpul.local'

/**
 * Ubah teks yang ditempel pengguna jadi path klaim di app ("/c/<pda>#k=...").
 * Terima URL penuh, URL tanpa https://, atau path saja. null bila bukan link klaim yang sah.
 */
export function claimPathFromInput(raw: string): string | null {
  const s = raw.trim()
  if (!s) return null
  const withScheme = /^[a-z][a-z0-9+.-]*:\/\//i.test(s) || s.startsWith('/') ? s : `https://${s}`
  try {
    const url = new URL(withScheme, BASE)
    const link = parseClaimLink({ pathname: url.pathname, hash: url.hash })
    return `/c/${link.pda.toBase58()}${url.hash}`
  } catch {
    return null
  }
}
