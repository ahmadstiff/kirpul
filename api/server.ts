// Entry Vercel Function (Bun runtime). Vercel mendeteksi panggilan Bun.serve() saat modul dimuat
// dan menyajikannya di /api/server. vercel.json me-rewrite /api/(.*) ke fungsi ini.
import { app } from '../server/app'
import { normalizeVercelRequest } from '../server/vercel-path'

Bun.serve({
  fetch: (req) => app.fetch(normalizeVercelRequest(req)),
})
