import type { Context } from 'hono'

// Error upstream tidak pernah di-cache CDN dan tidak membocorkan detail (termasuk URL berisi kunci).
export function upstreamFail(c: Context, e: unknown) {
  console.error('[upstream]', e instanceof Error ? e.message : e)
  c.header('Cache-Control', 'no-store')
  return c.json({ error: 'UPSTREAM_ERROR' as const }, 502)
}
