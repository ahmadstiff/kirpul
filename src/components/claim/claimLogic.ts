/**
 * Logika murni alur klaim penerima. Tanpa React, supaya mudah dites.
 */
import { PublicKey } from '@solana/web3.js'
import type { CashoutRow } from '../../lib/api'
import { ApiError } from '../../lib/api'
import { shortAddress } from '../../lib/format'
import { classifyTxError } from '../../lib/txStage'

/* ---------- Status halaman klaim ---------- */

export type ClaimView = 'invalid' | 'notfound' | 'mismatch' | 'waiting' | 'claimed' | 'refunded' | 'expired'

/**
 * Tentukan tampilan dari hasil parse link dan akun on-chain.
 * seedOk = Keypair.fromSeed(seed).publicKey sama dengan transfer.claimPubkey.
 */
export function claimViewOf(args: {
  linkOk: boolean
  found: boolean
  seedOk: boolean
  status: 'open' | 'claimed' | 'refunded'
  expiresAt: number
  nowSec?: number
}): ClaimView {
  if (!args.linkOk) return 'invalid'
  if (!args.found) return 'notfound'
  if (!args.seedOk) return 'mismatch'
  if (args.status === 'claimed') return 'claimed'
  if (args.status === 'refunded') return 'refunded'
  const now = args.nowSec ?? Date.now() / 1000
  return now >= args.expiresAt ? 'expired' : 'waiting'
}

/* ---------- Alamat tujuan ---------- */

const BASE58 = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/

/**
 * Ambil alamat Solana dari input atau isi QR.
 * Menerima alamat biasa dan URI "solana:<alamat>?amount=...". null bila tidak valid.
 */
export function parseSolanaAddress(input: string): PublicKey | null {
  let s = input.trim()
  if (!s) return null
  if (s.toLowerCase().startsWith('solana:')) s = s.slice(7)
  s = s.split(/[?#]/)[0].trim()
  if (!BASE58.test(s)) return null
  try {
    return new PublicKey(s)
  } catch {
    return null
  }
}

/* ---------- Daftar tempat cair ---------- */

export type RankedExchange = CashoutRow & { gets: number; best: boolean }

/** Urutkan harga IDR terbesar dulu, hitung perkiraan rupiah yang diterima. */
export function rankExchanges(rows: CashoutRow[], amount: number): RankedExchange[] {
  return rows
    .filter((r) => Number.isFinite(r.last) && r.last > 0)
    .map((r, i) => ({ r, i }))
    .sort((a, b) => b.r.last - a.r.last || a.i - b.i)
    .map(({ r }, i) => ({ ...r, gets: amount * r.last, best: i === 0 }))
}

export type TrustTone = 'trusted' | 'check' | 'low' | 'unknown'
export function trustToneOf(score: CashoutRow['trustScore']): TrustTone {
  if (score === 'green') return 'trusted'
  if (score === 'yellow') return 'check'
  if (score === 'red') return 'low'
  return 'unknown'
}

/* ---------- Error klaim ---------- */

export type ClaimErrorCode =
  | 'INVALID_BODY'
  | 'INVALID_TX'
  | 'WRONG_FEE_PAYER'
  | 'FORBIDDEN_INSTRUCTION'
  | 'NOT_OPEN'
  | 'EXPIRED'
  | 'SIMULATION_FAILED'
  | 'RPC_ERROR'
  | 'HTTP_ERROR'
  | 'RELAYER_NOT_CONFIGURED'
  | 'SEED_MISMATCH'
  | 'NETWORK'
  | 'TX_FAILED'
  | 'TIMEOUT'

const API_CODES = new Set<string>([
  'INVALID_BODY',
  'INVALID_TX',
  'WRONG_FEE_PAYER',
  'FORBIDDEN_INSTRUCTION',
  'NOT_OPEN',
  'EXPIRED',
  'SIMULATION_FAILED',
  'RPC_ERROR',
])

/** Kode error yang tidak bisa diperbaiki dengan mencoba lagi. */
export const FINAL_CLAIM_ERRORS: ReadonlySet<ClaimErrorCode> = new Set<ClaimErrorCode>([
  'NOT_OPEN',
  'EXPIRED',
  'SEED_MISMATCH',
  'RELAYER_NOT_CONFIGURED',
])

/**
 * Kelompokkan error klaim ke tahap akhir TxProgress dan kode pesan.
 * Error relay (ApiError) selalu 'failed'. Error lain lewat classifyTxError.
 */
export function classifyClaimError(err: unknown): { stage: 'expired' | 'failed'; code: ClaimErrorCode } {
  if (err instanceof ApiError) {
    return { stage: 'failed', code: API_CODES.has(err.code) ? (err.code as ClaimErrorCode) : 'HTTP_ERROR' }
  }
  const msg = (err as { message?: string } | null)?.message ?? ''
  if (msg === 'RELAYER_NOT_CONFIGURED' || msg === 'SEED_MISMATCH') return { stage: 'failed', code: msg }
  if (msg.startsWith('TX_FAILED')) return { stage: 'failed', code: 'TX_FAILED' }
  const stage = classifyTxError(err)
  if (stage === 'expired') return { stage: 'expired', code: 'TIMEOUT' }
  if (err instanceof TypeError) return { stage: 'failed', code: 'NETWORK' }
  return { stage: 'failed', code: 'HTTP_ERROR' }
}

/* ---------- Bagikan ---------- */

/** Link bagikan WhatsApp tanpa nomor (pengguna memilih kontak sendiri). */
export const whatsappShareUrl = (text: string) => `https://wa.me/?text=${encodeURIComponent(text)}`

/** Tujuan klaim untuk teks sukses: nama exchange, atau alamat pendek. */
export function destinationLabel(exchangeName: string | null | undefined, recipient: string): string {
  if (exchangeName) return exchangeName
  return shortAddress(recipient)
}
