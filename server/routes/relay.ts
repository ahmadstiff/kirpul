import { Hono } from 'hono'
import { bodyLimit } from 'hono/body-limit'
import { z } from 'zod'
import { LIMITS, RelayError, relayClaim, type RelayDeps } from '../lib/relay'
import { rateLimit } from '../lib/rate-limit'

export const RelayBody = z.strictObject({
  tx: z.string().min(1).max(LIMITS.maxTxBase64Length),
})

const invalidBody = { error: 'INVALID_BODY' as const }

export function relayRoute(getDeps: () => RelayDeps, opts: { rateLimitMax?: number } = {}) {
  return new Hono().post(
    '/',
    // Body JSON berisi satu transaksi base64; 4 KB sudah longgar.
    bodyLimit({ maxSize: 4 * 1024, onError: (c) => c.json(invalidBody, 400) }),
    rateLimit({ windowMs: 60_000, max: opts.rateLimitMax ?? 10 }),
    async (c) => {
      c.header('Cache-Control', 'no-store')
      let parsed: z.infer<typeof RelayBody>
      try {
        const r = RelayBody.safeParse(await c.req.json())
        if (!r.success) return c.json(invalidBody, 400)
        parsed = r.data
      } catch {
        return c.json(invalidBody, 400)
      }

      // getDeps() di luar try: env relayer yang salah menjadi 500 SERVER_MISCONFIGURED lewat onError.
      const deps = getDeps()
      try {
        const result = await relayClaim(parsed.tx, deps)
        return c.json(result, 200)
      } catch (e) {
        if (e instanceof RelayError) {
          if (e.status >= 500) console.error('[relay]', e.message)
          if (e.code === 'SIMULATION_FAILED') return c.json({ error: e.code, logs: e.logs ?? [] }, 422)
          if (e.status === 502) {
            return c.json(e.signature ? { error: e.code, signature: e.signature } : { error: e.code }, 502)
          }
          return c.json({ error: e.code }, 400)
        }
        console.error('[relay] tak terduga', e instanceof Error ? e.message : e)
        return c.json({ error: 'RPC_ERROR' as const }, 502)
      }
    },
  )
}
