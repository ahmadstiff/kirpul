import { PublicKey } from '@solana/web3.js'
import { z } from 'zod'
import idl from '../idl/kirpul_escrow.json'

/**
 * Hanya nilai VITE_* yang boleh dibaca di browser. Semua ikut ke bundle,
 * jadi tidak ada rahasia di sini.
 */
const schema = z.object({
  VITE_SOLANA_RPC_URL: z.string().url().default('https://api.devnet.solana.com'),
  // Kosong berarti pakai address dari IDL (berguna sebelum `anchor keys sync`).
  VITE_PROGRAM_ID: z.string().optional().default(''),
  VITE_USDC_MINT: z.string().default('4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU'),
  VITE_RELAYER_PUBKEY: z.string().optional().default(''),
  // Kosong berarti USDT belum tersedia di devnet: pilihan USDT tampil nonaktif.
  VITE_USDT_MINT: z.string().optional().default(''),
})

const raw = schema.parse({
  VITE_SOLANA_RPC_URL: import.meta.env.VITE_SOLANA_RPC_URL || undefined,
  VITE_PROGRAM_ID: import.meta.env.VITE_PROGRAM_ID || undefined,
  VITE_USDC_MINT: import.meta.env.VITE_USDC_MINT || undefined,
  VITE_RELAYER_PUBKEY: import.meta.env.VITE_RELAYER_PUBKEY || undefined,
  VITE_USDT_MINT: import.meta.env.VITE_USDT_MINT || undefined,
})

function toKey(value: string, name: string): PublicKey | null {
  if (!value) return null
  try {
    return new PublicKey(value)
  } catch {
    console.warn(`[env] ${name} bukan public key yang valid: ${value}`)
    return null
  }
}

export const env = {
  rpcUrl: raw.VITE_SOLANA_RPC_URL,
  programId: toKey(raw.VITE_PROGRAM_ID, 'VITE_PROGRAM_ID') ?? new PublicKey(idl.address),
  usdcMint: toKey(raw.VITE_USDC_MINT, 'VITE_USDC_MINT')!,
  /** null bila USDT devnet belum disetel. */
  usdtMint: toKey(raw.VITE_USDT_MINT, 'VITE_USDT_MINT'),
  /** null bila belum diisi. Klaim tanpa wallet butuh nilai ini. */
  relayerPubkey: toKey(raw.VITE_RELAYER_PUBKEY, 'VITE_RELAYER_PUBKEY'),
  cluster: 'devnet' as const,
  usdcDecimals: 6,
  /** Batas demo, sama dengan program: 100 USDC. */
  maxAmountBase: 100_000_000n,
} as const

export const explorerTx = (sig: string) => `https://explorer.solana.com/tx/${sig}?cluster=devnet`
export const explorerAddress = (addr: string) =>
  `https://explorer.solana.com/address/${addr}?cluster=devnet`
