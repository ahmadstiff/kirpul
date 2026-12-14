import { Hono } from 'hono'
import { z } from 'zod'
import { zValidator } from '@hono/zod-validator'
import { ASSETS, type CoinGecko } from '../lib/coingecko'
import { upstreamFail } from './shared'

// Kontrak memakai days=30. 7 dan 90 diizinkan untuk eksperimen, default 30.
export const ChartQuery = z.object({
  days: z.enum(['7', '30', '90']).default('30').transform(Number),
  asset: z
    .string()
    .default('usdc')
    .transform((v) => v.toLowerCase())
    .pipe(z.enum(ASSETS)),
})

export function chartRoute(getCg: () => CoinGecko) {
  return new Hono().get(
    '/',
    zValidator('query', ChartQuery, (r, c) => {
      if (!r.success) {
        const bad = r.error.issues.some((i) => i.path[0] === 'asset')
        return c.json({ error: bad ? 'INVALID_ASSET' : 'INVALID_DAYS' }, 400)
      }
    }),
    async (c) => {
      const { days, asset } = c.req.valid('query')
      // getCg() di luar try: env yang salah diteruskan ke onError (500 SERVER_MISCONFIGURED).
      const cg = getCg()
      try {
        const body = await cg.chart(days, asset)
        c.header('Cache-Control', 'public, s-maxage=3600, stale-while-revalidate=600')
        return c.json(body, 200)
      } catch (e) {
        return upstreamFail(c, e)
      }
    },
  )
}
