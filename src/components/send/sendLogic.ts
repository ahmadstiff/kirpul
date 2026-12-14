import { PublicKey } from '@solana/web3.js'

/**
 * Logika murni alur Send: baca alamat dari teks atau QR, cek nominal.
 * Tidak menyentuh DOM atau jaringan, supaya mudah dites.
 */

const BASE58 = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/

/** Public key Solana yang valid (on-curve tidak wajib), atau null. */
export function toPublicKey(input: string): PublicKey | null {
  const s = input.trim()
  if (!BASE58.test(s)) return null
  try {
    return new PublicKey(s)
  } catch {
    return null
  }
}

export const isValidAddress = (input: string) => toPublicKey(input) !== null

/**
 * Ambil alamat dari teks QR: alamat base58 polos, atau URI `solana:<alamat>?amount=...`.
 * Hasil berupa base58, atau null bila bukan alamat Solana.
 */
export function parseSolanaInput(raw: string): string | null {
  let s = raw.trim()
  if (!s) return null
  const m = s.match(/^solana:(?:\/\/)?([^?#]+)/i)
  if (m) {
    try {
      s = decodeURIComponent(m[1])
    } catch {
      return null
    }
  }
  const key = toPublicKey(s)
  return key ? key.toBase58() : null
}

/**
 * Rapikan ketikan nominal: hanya angka dan satu pemisah desimal (titik atau koma),
 * paling banyak `decimals` angka di belakang koma.
 */
export function sanitizeAmountInput(input: string, decimals = 2): string {
  let out = ''
  let sep = false
  let frac = 0
  for (const ch of input) {
    if (ch >= '0' && ch <= '9') {
      if (sep) {
        if (frac >= decimals) continue
        frac++
      }
      out += ch
    } else if ((ch === '.' || ch === ',') && !sep && decimals > 0) {
      sep = true
      out += out ? ch : `0${ch}`
    }
  }
  // Nol di depan yang berlebih: "007" jadi "7", "0.5" tetap.
  return out.replace(/^0+(?=\d)/, '')
}

export type AmountIssue = 'empty' | 'tooLarge' | 'insufficient' | null

/** Cek nominal (base unit) terhadap saldo dan batas demo. */
export function amountIssue(args: { amountBase: bigint; balanceBase: bigint; maxBase: bigint }): AmountIssue {
  if (args.amountBase <= 0n) return 'empty'
  if (args.amountBase > args.maxBase) return 'tooLarge'
  if (args.amountBase > args.balanceBase) return 'insufficient'
  return null
}

/** Base unit ke string ketikan tanpa nol di belakang: 1500000n -> "1.5". */
export function baseToInput(base: bigint, decimals = 6): string {
  const neg = base < 0n
  const abs = neg ? -base : base
  const unit = 10n ** BigInt(decimals)
  const whole = abs / unit
  const frac = (abs % unit).toString().padStart(decimals, '0').replace(/0+$/, '')
  return `${neg ? '-' : ''}${whole}${frac ? `.${frac}` : ''}`
}

/**
 * Nominal lokal terbesar yang tetap muat di saldo token, dibulatkan ke bawah 2 desimal.
 * usdcInLocal = harga 1 USDC dalam mata uang lokal.
 */
export function maxLocalFor(tokenUi: number, usdcInLocal: number): number {
  if (!(tokenUi > 0) || !(usdcInLocal > 0)) return 0
  return Math.floor(tokenUi * usdcInLocal * 100) / 100
}

/** Lebar input nominal dalam satuan ch, supaya angka besar tetap di tengah. */
export const amountWidthCh = (value: string, placeholder = '0') => Math.max(1, (value || placeholder).length) + 0.2

/** Urutan warna avatar untuk daftar orang dan alamat terakhir. */
export const TONES = ['yel', 'mint', 'ink'] as const
