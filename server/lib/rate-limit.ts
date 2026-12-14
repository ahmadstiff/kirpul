import type { MiddlewareHandler } from 'hono'

// Batas per IP per instance (fixed window). Tanpa DB, hitungan tidak dibagi antar instance
// serverless, jadi ini hanya rem darurat, bukan rate limit global.
export function rateLimit(opts: { windowMs: number; max: number; now?: () => number }): MiddlewareHandler {
  const now = opts.now ?? Date.now
  const hits = new Map<string, { count: number; resetAt: number }>()
  return async (c, next) => {
    const ip =
      c.req.header('x-real-ip') ?? c.req.header('x-forwarded-for')?.split(',')[0]?.trim() ?? 'unknown'
    const t = now()
    if (hits.size > 10_000) {
      for (const [k, v] of hits) if (v.resetAt <= t) hits.delete(k)
    }
    const entry = hits.get(ip)
    if (!entry || entry.resetAt <= t) {
      hits.set(ip, { count: 1, resetAt: t + opts.windowMs })
    } else if (++entry.count > opts.max) {
      c.header('Retry-After', String(Math.ceil((entry.resetAt - t) / 1000)))
      c.header('Cache-Control', 'no-store')
      return c.json({ error: 'RATE_LIMITED' }, 429)
    }
    await next()
  }
}
