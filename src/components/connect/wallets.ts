import { WalletReadyState } from '@solana/wallet-adapter-base'

/** Wallet yang ditawarkan di layar Connect. Huruf dipakai bila adapter tidak menyediakan logo. */
export type WalletOption = {
  name: 'Phantom' | 'Solflare' | 'Backpack'
  letter: string
  tile: string
  ink: string
  site: string
  siteLabel: string
}

export const WALLET_OPTIONS: WalletOption[] = [
  { name: 'Phantom', letter: 'P', tile: '#AB9FF2', ink: '#111814', site: 'https://phantom.com', siteLabel: 'phantom.com' },
  { name: 'Solflare', letter: 'S', tile: '#FFD9A0', ink: '#111814', site: 'https://solflare.com', siteLabel: 'solflare.com' },
  { name: 'Backpack', letter: 'B', tile: '#E33E3F', ink: '#FFFFFF', site: 'https://backpack.app', siteLabel: 'backpack.app' },
]

/** Ekstensi terpasang di browser ini. */
export const isInstalled = (s: WalletReadyState | undefined) => s === WalletReadyState.Installed

/** Bisa dihubungkan sekarang (terpasang, atau bisa dimuat lewat web seperti Solflare). */
export const isConnectable = (s: WalletReadyState | undefined) =>
  s === WalletReadyState.Installed || s === WalletReadyState.Loadable

// The icon is supplied by a browser extension, so only inline images are accepted.
export function walletIcon(adapter: { icon?: unknown } | undefined): string | undefined {
  const icon = adapter?.icon
  return typeof icon === 'string' && icon.startsWith('data:image/') ? icon : undefined
}

/** Jenis gagal connect: pengguna menolak/menutup, atau masalah lain. */
export function classifyConnectError(e: unknown): 'rejected' | 'failed' {
  if (!(e instanceof Error)) return 'failed'
  if (e.name === 'WalletWindowClosedError') return 'rejected'
  const inner = (e as Error & { error?: unknown }).error
  const code = typeof inner === 'object' && inner && 'code' in inner ? (inner as { code: unknown }).code : undefined
  if (code === 4001) return 'rejected'
  const text = `${e.message} ${inner instanceof Error ? inner.message : ''}`
  return /reject|denied|cancel|closed|declined/i.test(text) ? 'rejected' : 'failed'
}

/** Path tujuan setelah connect. Hanya path internal, cegah redirect ke situs lain. */
export function safeNext(next: string | null | undefined): string {
  if (!next || !next.startsWith('/') || next.startsWith('//') || next.startsWith('/\\')) return '/'
  if (next.startsWith('/connect') || next.startsWith('/welcome')) return '/'
  return next
}
