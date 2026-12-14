import { Hono } from 'hono'
import bs58 from 'bs58'
import { Connection, Keypair, PublicKey } from '@solana/web3.js'
import { loadCgEnv, loadChainEnv, loadRelayEnv, EnvError } from './env'
import { createCoinGecko, type CoinGecko } from './lib/coingecko'
import type { RelayDeps } from './lib/relay'
import type { ChainDeps } from './lib/chain'
import { pricesRoute } from './routes/prices'
import { chartRoute } from './routes/chart'
import { cashoutRoute } from './routes/cashout'
import { relayRoute } from './routes/relay'
import { analyticsRoute, portfolioRoute } from './routes/chain'

export interface AppDeps {
  coingecko?: () => CoinGecko
  relay?: () => RelayDeps
  chain?: () => ChainDeps
  rateLimitMax?: number
  now?: () => number
}

// Dibuat malas (lazy) dan disimpan per instance: env baru dibaca saat endpoint pertama dipanggil.
function once<T>(fn: () => T): () => T {
  let v: T | undefined
  return () => (v ??= fn())
}

const defaultCoinGecko = once(() => createCoinGecko({ env: loadCgEnv() }))

// Satu Connection per instance, dipakai bersama oleh relay dan baca chain.
const connection = once(() => new Connection(loadChainEnv().HELIUS_RPC_URL, 'confirmed'))

const defaultChain = once((): ChainDeps => {
  const env = loadChainEnv()
  return {
    rpc: connection(),
    programId: new PublicKey(env.PROGRAM_ID),
    usdcMint: new PublicKey(env.USDC_MINT),
    usdtMint: env.USDT_MINT ? new PublicKey(env.USDT_MINT) : undefined,
  }
})

const defaultRelay = once((): RelayDeps => {
  const env = loadRelayEnv()
  return {
    rpc: connection(),
    relayer: Keypair.fromSecretKey(bs58.decode(env.RELAYER_SECRET_KEY)),
    programId: new PublicKey(env.PROGRAM_ID),
    usdcMint: new PublicKey(env.USDC_MINT),
    usdtMint: env.USDT_MINT ? new PublicKey(env.USDT_MINT) : undefined,
  }
})

export function createApp(deps: AppDeps = {}) {
  const cg = deps.coingecko ?? defaultCoinGecko
  const relay = deps.relay ?? defaultRelay
  const chain = deps.chain ?? defaultChain

  const app = new Hono()
    .basePath('/api')
    .get('/health', (c) => {
      // Dipakai saat deploy pertama untuk memastikan path asli sampai ke Hono setelah rewrite.
      c.header('Cache-Control', 'no-store')
      return c.json({ ok: true, path: new URL(c.req.url).pathname })
    })
    .route('/prices', pricesRoute(cg))
    .route('/chart', chartRoute(cg))
    .route('/cashout', cashoutRoute(cg))
    .route('/claim/relay', relayRoute(relay, { rateLimitMax: deps.rateLimitMax }))
    .route('/portfolio', portfolioRoute(chain, cg, { rateLimitMax: deps.rateLimitMax, now: deps.now }))
    .route('/analytics', analyticsRoute(chain, cg, { rateLimitMax: deps.rateLimitMax, now: deps.now }))

  app.notFound((c) => c.json({ error: 'NOT_FOUND' }, 404))
  app.onError((err, c) => {
    // Env yang salah tidak boleh membocorkan nilai; hanya nama variabel yang dicatat.
    console.error('[app]', err.message)
    c.header('Cache-Control', 'no-store')
    if (err instanceof EnvError) return c.json({ error: 'SERVER_MISCONFIGURED' }, 500)
    return c.json({ error: 'INTERNAL_ERROR' }, 500)
  })
  return app
}

export const app = createApp()
export type AppType = typeof app
