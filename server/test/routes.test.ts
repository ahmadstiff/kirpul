import { describe, expect, it } from 'vitest'
import simplePrice from './fixtures/simple-price.json'
import marketChart from './fixtures/market-chart.json'
import tickersUsdc from './fixtures/tickers-usdc.json'
import { createApp } from '../app'
import { createCoinGecko } from '../lib/coingecko'
import { normalizeVercelRequest } from '../vercel-path'

const env = { CG_DEMO_API_KEY: 'CG-test-key-bukan-asli', CG_BASE_URL: 'https://cg.test/api/v3' }

function appWith(fetchImpl: (url: string) => Promise<Response>) {
  const cg = createCoinGecko({ env, fetch: fetchImpl })
  return createApp({ coingecko: () => cg, relay: () => { throw new Error('tidak dipakai') } })
}

const router = async (url: string) => {
  const body = url.includes('/simple/price') ? simplePrice : url.includes('market_chart') ? marketChart : tickersUsdc
  return new Response(JSON.stringify(body), { status: 200 })
}

describe('GET /api/prices', () => {
  it('currency valid (huruf kecil diterima) dan header Cache-Control sesuai kontrak', async () => {
    const res = await appWith(router).request('/api/prices?currency=hkd')
    expect(res.status).toBe(200)
    expect(res.headers.get('cache-control')).toBe('public, s-maxage=60, stale-while-revalidate=60')
    expect(await res.json()).toMatchObject({ currency: 'HKD', usdcInLocal: 7.79, usdcInIdr: 16212.5 })
  })

  it.each(['EUR', '', 'HKD%00', 'idr'])('currency %s ditolak INVALID_CURRENCY', async (cur) => {
    const res = await appWith(router).request(`/api/prices?currency=${cur}`)
    expect(res.status).toBe(400)
    expect(await res.json()).toEqual({ error: 'INVALID_CURRENCY' })
  })

  it('tanpa currency ditolak INVALID_CURRENCY', async () => {
    const res = await appWith(router).request('/api/prices')
    expect(res.status).toBe(400)
    expect(await res.json()).toEqual({ error: 'INVALID_CURRENCY' })
  })

  it('upstream gagal menjadi 502 UPSTREAM_ERROR dengan no-store', async () => {
    const res = await appWith(async () => new Response('x', { status: 500 })).request('/api/prices?currency=USD')
    expect(res.status).toBe(502)
    expect(res.headers.get('cache-control')).toBe('no-store')
    expect(await res.json()).toEqual({ error: 'UPSTREAM_ERROR' })
  })
})

describe('GET /api/chart dan /api/cashout', () => {
  it('chart default days=30 dengan s-maxage=3600', async () => {
    const res = await appWith(router).request('/api/chart')
    expect(res.status).toBe(200)
    expect(res.headers.get('cache-control')).toContain('s-maxage=3600')
    expect(await res.json()).toMatchObject({ vsCurrency: 'idr', days: 30, latest: 16212.5 })
  })

  it('cashout usdc terurut dan s-maxage=300', async () => {
    const res = await appWith(router).request('/api/cashout?asset=usdc')
    expect(res.status).toBe(200)
    expect(res.headers.get('cache-control')).toContain('s-maxage=300')
    const body = (await res.json()) as { rows: Array<{ exchangeId: string }> }
    expect(body.rows.map((r) => r.exchangeId)).toEqual(['toko_crypto', 'indodax'])
  })

  it('asset tidak dikenal ditolak', async () => {
    const res = await appWith(router).request('/api/cashout?asset=btc')
    expect(res.status).toBe(400)
  })

  it('cashout scope=all memuat semua exchange IDR', async () => {
    const res = await appWith(router).request('/api/cashout?asset=usdc&scope=all')
    const body = (await res.json()) as { rows: Array<{ exchangeId: string }>; scope: string }
    expect(body.scope).toBe('all')
    expect(body.rows.map((r) => r.exchangeId)).toEqual(['pasar_kecil', 'toko_crypto', 'indodax'])
  })

  it('cashout scope tidak dikenal ditolak INVALID_SCOPE', async () => {
    const res = await appWith(router).request('/api/cashout?scope=semua')
    expect(res.status).toBe(400)
    expect(await res.json()).toEqual({ error: 'INVALID_SCOPE' })
  })

  it('chart asset=usdt diterima, asset asing ditolak INVALID_ASSET', async () => {
    const ok = await appWith(router).request('/api/chart?asset=USDT')
    expect(ok.status).toBe(200)
    expect(await ok.json()).toMatchObject({ asset: 'usdt', days: 30 })
    const bad = await appWith(router).request('/api/chart?asset=btc')
    expect(bad.status).toBe(400)
    expect(await bad.json()).toEqual({ error: 'INVALID_ASSET' })
  })

  it('rute tak dikenal 404 JSON', async () => {
    const res = await appWith(router).request('/api/nope')
    expect(res.status).toBe(404)
    expect(await res.json()).toEqual({ error: 'NOT_FOUND' })
  })
})

describe('normalisasi path Vercel', () => {
  const app = appWith(router)
  const pathOf = async (url: string) => {
    const res = await app.fetch(normalizeVercelRequest(new Request(url)))
    return ((await res.json()) as { path: string }).path
  }
  it('path asli dipertahankan', async () => {
    expect(await pathOf('https://x.vercel.app/api/health?__path=health')).toBe('/api/health')
  })
  it('path dipulihkan dari __path bila fungsi menerima /api/server', async () => {
    expect(await pathOf('https://x.vercel.app/api/server?__path=health')).toBe('/api/health')
  })
  it('query asli tetap ada dan __path dibuang', () => {
    const r = normalizeVercelRequest(new Request('https://x/api/server?currency=HKD&__path=prices'))
    expect(r.url).toBe('https://x/api/prices?currency=HKD')
  })
  it('__path dengan traversal ditolak', () => {
    const r = normalizeVercelRequest(new Request('https://x/api/server?__path=..%2F..%2Fetc'))
    expect(new URL(r.url).pathname).toBe('/api/__invalid')
  })
})
