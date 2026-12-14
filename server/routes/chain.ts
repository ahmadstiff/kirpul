import { Hono, type Context } from 'hono'
import { z } from 'zod'
import { zValidator } from '@hono/zod-validator'
import { PublicKey } from '@solana/web3.js'
import type { CoinGecko } from '../lib/coingecko'
import { ChainError, getAnalytics, getPortfolio, type ChainDeps } from '../lib/chain'
import { rateLimit } from '../lib/rate-limit'

const pubkey = z.string().transform((v, ctx) => {
  try {
    return new PublicKey(v)
  } catch {
    ctx.addIssue({ code: 'custom', message: 'bukan public key' })
    return z.NEVER
  }
})

export const PortfolioQuery = z.object({ owner: pubkey })

export const AnalyticsQuery = z.object({
  sender: pubkey,
  months: z.coerce.number().int().min(1).max(12).default(6),
  // Offset zona waktu dalam menit untuk pengelompokan bulan. Default WIB (UTC+7).
  tz: z.coerce.number().int().min(-720).max(840).default(420),
})

function chainFail(c: Context, e: unknown) {
  c.header('Cache-Control', 'no-store')
  if (e instanceof ChainError) {
    console.error('[chain]', e.message)
    return c.json({ error: 'RPC_ERROR' as const }, 502)
  }
  throw e
}

export interface ChainRouteOpts {
  rateLimitMax?: number
  now?: () => number
}

/** GET /api/portfolio: saldo USDC dan USDT satu wallet dalam IDR, untuk kartu saldo Home. */
export function portfolioRoute(getDeps: () => ChainDeps, getCg: () => CoinGecko, opts: ChainRouteOpts = {}) {
  return new Hono().get(
    '/',
    rateLimit({ windowMs: 60_000, max: opts.rateLimitMax ?? 60 }),
    zValidator('query', PortfolioQuery, (r, c) => {
      if (!r.success) return c.json({ error: 'INVALID_OWNER' }, 400)
    }),
    async (c) => {
      const { owner } = c.req.valid('query')
      // Saldo berubah setelah tiap transaksi; frontend meng-invalidate query ini, jadi CDN tidak boleh menyimpan.
      c.header('Cache-Control', 'no-store')
      const deps = getDeps()
      const cg = getCg()
      try {
        return c.json(await getPortfolio(owner, deps, cg), 200)
      } catch (e) {
        return chainFail(c, e)
      }
    },
  )
}

/** GET /api/analytics: ringkasan kiriman satu pengirim, dihitung dari akun Transfer di chain. */
export function analyticsRoute(getDeps: () => ChainDeps, getCg: () => CoinGecko, opts: ChainRouteOpts = {}) {
  const now = opts.now ?? Date.now
  return new Hono().get(
    '/',
    // Lebih mahal (getProgramAccounts + baca transaksi klaim), jadi batasnya lebih ketat.
    rateLimit({ windowMs: 60_000, max: opts.rateLimitMax ?? 20 }),
    zValidator('query', AnalyticsQuery, (r, c) => {
      if (!r.success) {
        const field = r.error.issues[0]?.path[0]
        const error = field === 'months' ? 'INVALID_MONTHS' : field === 'tz' ? 'INVALID_TZ' : 'INVALID_SENDER'
        return c.json({ error }, 400)
      }
    }),
    async (c) => {
      const { sender, months, tz } = c.req.valid('query')
      c.header('Cache-Control', 'no-store')
      const deps = getDeps()
      const cg = getCg()
      try {
        const body = await getAnalytics(sender, deps, cg, {
          nowSec: Math.floor(now() / 1000),
          months,
          tzOffsetMin: tz,
        })
        return c.json(body, 200)
      } catch (e) {
        return chainFail(c, e)
      }
    },
  )
}
