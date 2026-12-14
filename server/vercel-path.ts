// Rewrite Vercel biasanya mempertahankan path asli (/api/prices) di request.url.
// Bila ternyata fungsi menerima /api/server?__path=prices, path dipulihkan dari parameter
// __path yang ditambahkan oleh rewrite di vercel.json. Dengan begitu rute Hono tetap cocok.
export function normalizeVercelRequest(req: Request): Request {
  const url = new URL(req.url)
  const raw = url.searchParams.get('__path')
  url.searchParams.delete('__path')
  if (url.pathname === '/api/server' || url.pathname.startsWith('/api/server/')) {
    if (raw === null) {
      url.pathname = '/api' + url.pathname.slice('/api/server'.length)
    } else {
      const clean = raw.replace(/^\/+/, '')
      // Tolak traversal; segmen path hanya huruf, angka, '-', '_' dan '/'.
      if (!/^[A-Za-z0-9/_-]*$/.test(clean)) url.pathname = '/api/__invalid'
      else url.pathname = '/api/' + clean
    }
  } else if (raw === null) {
    return req
  }
  return new Request(url, req)
}
