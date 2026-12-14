import { Hono } from 'hono'
import { z } from 'zod'
import { zValidator } from '@hono/zod-validator'
import { ASSETS, CASHOUT_SCOPES, type CoinGecko } from '../lib/coingecko'
import { upstreamFail } from './shared'

export const CashoutQuery = z.object({
  asset: z
    .string()
    .default('usdc')
    .transform((v) => v.toLowerCase())
    .pipe(z.enum(ASSETS)),
  // featured = Indodax dan Tokocrypto (default); all = semua exchange dengan pasangan IDR.
  scope: z.enum(CASHOUT_SCOPES).default('featured'),
})

export function cashoutRoute(getCg: () => CoinGecko) {
  return new Hono().get(
    '/',
    zValidator('query', CashoutQuery, (r, c) => {
      if (!r.success) {
        const bad = r.error.issues.some((i) => i.path[0] === 'scope')
        return c.json({ error: bad ? 'INVALID_SCOPE' : 'INVALID_ASSET' }, 400)
      }
    }),
    async (c) => {
      const { asset, scope } = c.req.valid('query')
      // getCg() di luar try: env yang salah diteruskan ke onError (500 SERVER_MISCONFIGURED).
      const cg = getCg()
      try {
        const body = await cg.cashout(asset, scope)
        c.header('Cache-Control', 'public, s-maxage=300, stale-while-revalidate=300')
        return c.json(body, 200)
      } catch (e) {
        return upstreamFail(c, e)
      }
    },
  )
}
