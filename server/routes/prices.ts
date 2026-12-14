import { Hono } from 'hono'
import { z } from 'zod'
import { zValidator } from '@hono/zod-validator'
import { CURRENCIES, type CoinGecko } from '../lib/coingecko'
import { upstreamFail } from './shared'

export const PricesQuery = z.object({
  // Huruf kecil diterima lalu dinormalisasi ke huruf besar.
  currency: z
    .string()
    .transform((v) => v.toUpperCase())
    .pipe(z.enum(CURRENCIES)),
})

export function pricesRoute(getCg: () => CoinGecko) {
  return new Hono().get(
    '/',
    zValidator('query', PricesQuery, (r, c) => {
      if (!r.success) return c.json({ error: 'INVALID_CURRENCY' }, 400)
    }),
    async (c) => {
      const { currency } = c.req.valid('query')
      // getCg() di luar try: env yang salah diteruskan ke onError (500 SERVER_MISCONFIGURED).
      const cg = getCg()
      try {
        const body = await cg.prices(currency)
        c.header('Cache-Control', 'public, s-maxage=60, stale-while-revalidate=60')
        return c.json(body, 200)
      } catch (e) {
        return upstreamFail(c, e)
      }
    },
  )
}
