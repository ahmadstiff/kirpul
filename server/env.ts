import { z } from 'zod'
import bs58 from 'bs58'
import { PublicKey } from '@solana/web3.js'

// Env dipisah per fitur: endpoint harga tetap jalan walau env relayer belum diisi.
type RawEnv = Record<string, string | undefined>

const pubkey = z.string().refine((v) => {
  try {
    new PublicKey(v)
    return true
  } catch {
    return false
  }
}, 'bukan public key base58 yang valid')

const CgEnvSchema = z.object({
  CG_DEMO_API_KEY: z.string().min(10, 'CG_DEMO_API_KEY wajib diisi'),
  CG_BASE_URL: z.url().default('https://api.coingecko.com/api/v3'),
})

// Env baca chain (saldo, analytics): tanpa kunci relayer, jadi Home dan Analytics tetap jalan
// walau RELAYER_SECRET_KEY belum diisi. USDT_MINT opsional; bila kosong, hanya USDC yang dipakai.
const ChainEnvSchema = z.object({
  HELIUS_RPC_URL: z.url(),
  PROGRAM_ID: pubkey,
  USDC_MINT: pubkey,
  USDT_MINT: z.preprocess((v) => (v === '' ? undefined : v), pubkey.optional()),
})

const RelayEnvSchema = ChainEnvSchema.extend({
  RELAYER_SECRET_KEY: z.string().refine((v) => {
    try {
      return bs58.decode(v).length === 64
    } catch {
      return false
    }
  }, 'RELAYER_SECRET_KEY harus bs58 dari 64 byte secret key'),
})

export type CgEnv = z.infer<typeof CgEnvSchema>
export type ChainEnv = z.infer<typeof ChainEnvSchema>
export type RelayEnv = z.infer<typeof RelayEnvSchema>

export class EnvError extends Error {}

function parse<T extends z.ZodType>(schema: T, raw: RawEnv, label: string): z.infer<T> {
  const result = schema.safeParse(raw)
  if (!result.success) {
    // Nama variabel saja yang dicatat, nilainya tidak pernah ditulis ke log.
    const fields = result.error.issues.map((i) => i.path.join('.')).join(', ')
    throw new EnvError(`Env ${label} tidak valid: ${fields}`)
  }
  return result.data
}

export const loadCgEnv = (raw: RawEnv = process.env): CgEnv => parse(CgEnvSchema, raw, 'CoinGecko')
export const loadChainEnv = (raw: RawEnv = process.env): ChainEnv => parse(ChainEnvSchema, raw, 'chain')
export const loadRelayEnv = (raw: RawEnv = process.env): RelayEnv => parse(RelayEnvSchema, raw, 'relayer')
