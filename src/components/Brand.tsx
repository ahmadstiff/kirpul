import type { TokenSymbol } from '../lib/tokens'

/** Tanda Kirpul: rumah + panah masuk. dark = tile kuning untuk latar gelap. */
export function LogoMark({ size = 28, dark = false }: { size?: number; dark?: boolean }) {
  const [tile, house, arrow] = dark ? ['#EBF441', '#111814', '#EBF441'] : ['#111814', '#EBF441', '#111814']
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden="true" className="block flex-none">
      <rect width="48" height="48" rx="14" fill={tile} />
      <path
        d="M24 10.5 37 21.6V34.5Q37 37.5 34 37.5H14Q11 37.5 11 34.5V21.6Z"
        fill={house}
        stroke={house}
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        d="M24 18.6V30.2M19.2 25.6 24 30.4l4.8-4.8"
        fill="none"
        stroke={arrow}
        strokeWidth="3.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

export function Logo({ size = 28, word = true, dark = false }: { size?: number; word?: boolean; dark?: boolean }) {
  return (
    <span role="img" aria-label="Kirpul" className="inline-flex items-center" style={{ gap: Math.max(6, size * 0.24) }}>
      <LogoMark size={size} dark={dark} />
      {word && (
        <span
          className="font-extrabold leading-none tracking-[-0.035em]"
          style={{ fontSize: Math.round(size * 0.72), color: dark ? '#FFFFFF' : '#111814' }}
        >
          kirpul
        </span>
      )}
    </span>
  )
}

export function UsdcIcon({ size = 18, label = false }: { size?: number; label?: boolean }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 2000 2000"
      className="inline-block flex-none align-middle"
      {...(label ? { role: 'img', 'aria-label': 'USDC' } : { 'aria-hidden': true })}
    >
      <path d="M1000 2000c554.17 0 1000-445.83 1000-1000S1554.17 0 1000 0 0 445.83 0 1000s445.83 1000 1000 1000z" fill="#2775CA" />
      <path
        d="M1275 1158.33c0-145.83-87.5-195.83-262.5-216.66-125-16.67-150-50-150-108.34s41.67-95.83 125-95.83c75 0 116.67 25 137.5 87.5 4.17 12.5 16.67 20.83 29.17 20.83h66.66c16.67 0 29.17-12.5 29.17-29.16v-4.17c-16.67-91.67-91.67-162.5-187.5-170.83v-100c0-16.67-12.5-29.17-33.33-33.34h-62.5c-16.67 0-29.17 12.5-33.34 33.34v95.83c-125 16.67-204.16 100-204.16 204.17 0 137.5 83.33 191.66 258.33 212.5 116.67 20.83 154.17 45.83 154.17 112.5s-58.34 112.5-137.5 112.5c-108.34 0-145.84-45.84-158.34-108.34-4.16-16.66-16.66-25-29.16-25h-70.84c-16.66 0-29.16 12.5-29.16 29.17v4.17c16.66 104.16 83.33 179.16 220.83 200v100c0 16.66 12.5 29.16 33.33 33.33h62.5c16.67 0 29.17-12.5 33.34-33.33v-100c125-20.84 208.33-108.34 208.33-220.84z"
        fill="#FFFFFF"
      />
      <path
        d="M787.5 1595.83c-325-116.66-491.67-479.16-370.83-800 62.5-175 200-308.33 370.83-370.83 16.67-8.33 25-20.83 25-41.67V325c0-16.67-8.33-29.17-25-33.33-4.17 0-12.5 0-16.67 4.16-395.83 125-612.5 545.84-487.5 941.67 75 233.33 254.17 412.5 487.5 487.5 16.67 8.33 33.34 0 37.5-16.67 4.17-4.16 4.17-8.33 4.17-16.66v-58.34c0-12.5-12.5-29.16-25-37.5zM1229.17 295.83c-16.67-8.33-33.34 0-37.5 16.67-4.17 4.17-4.17 8.33-4.17 16.67v58.33c0 16.67 12.5 33.33 25 41.67 325 116.66 491.67 479.16 370.83 800-62.5 175-200 308.33-370.83 370.83-16.67 8.33-25 20.83-25 41.67V1700c0 16.67 8.33 29.17 25 33.33 4.17 0 12.5 0 16.67-4.16 395.83-125 612.5-545.84 487.5-941.67-75-237.5-258.34-416.67-487.5-491.67z"
        fill="#FFFFFF"
      />
    </svg>
  )
}

export function UsdtIcon({ size = 18 }: { size?: number }) {
  return (
    <img
      src="/tokens/usdt.png"
      alt=""
      aria-hidden="true"
      width={size}
      height={size}
      className="inline-block flex-none rounded-full align-middle"
      style={{ width: size, height: size }}
    />
  )
}

export function TokenIcon({ token, size = 18 }: { token: TokenSymbol; size?: number }) {
  return token === 'USDC' ? <UsdcIcon size={size} /> : <UsdtIcon size={size} />
}

/** USDC + USDT bertumpuk, untuk label "Total balance". ring = warna latar di belakangnya. */
export function TokenPair({ size = 20, ring = '#EBF441' }: { size?: number; ring?: string }) {
  return (
    <span className="inline-flex flex-none items-center">
      <UsdcIcon size={size} />
      <span className="-ml-1.5 inline-flex rounded-full" style={{ boxShadow: `0 0 0 2px ${ring}` }}>
        <UsdtIcon size={size} />
      </span>
    </span>
  )
}

const EXCHANGE_FILE: Record<string, string> = {
  indodax: '/exchanges/indodax.png',
  tokocrypto: '/exchanges/tokocrypto.png',
  reku: '/exchanges/reku.png',
}

/** Logo exchange bila ada filenya, kalau tidak huruf pertama di tile. Maks 64 px (Reku dan Tokocrypto kecil). */
export function ExchangeLogo({ id, name, size = 40 }: { id: string; name: string; size?: number }) {
  const key = id.toLowerCase().replace(/[^a-z]/g, '')
  const file = EXCHANGE_FILE[key] ?? Object.entries(EXCHANGE_FILE).find(([k]) => key.includes(k))?.[1]
  const r = Math.round(size * 0.26)
  if (file) {
    return (
      <img
        src={file}
        alt={name}
        width={size}
        height={size}
        className="block flex-none"
        style={{ width: size, height: size, borderRadius: r, boxShadow: '0 0 0 1px #E4E9E7' }}
      />
    )
  }
  return (
    <span
      aria-hidden="true"
      className="flex flex-none items-center justify-center bg-fog font-bold text-ink-2"
      style={{ width: size, height: size, borderRadius: r, fontSize: size * 0.4 }}
    >
      {name.slice(0, 1).toUpperCase()}
    </span>
  )
}

/** Lingkaran tipis dekoratif di kartu kuning/gelap. */
export function AccentRings({ opacity = 0.25, color = '#111814' }: { opacity?: number; color?: string }) {
  return (
    <svg
      width="100%"
      height="100%"
      viewBox="0 0 340 200"
      preserveAspectRatio="xMidYMid slice"
      aria-hidden="true"
      className="pointer-events-none absolute inset-0"
      style={{ opacity }}
    >
      <circle cx="320" cy="-10" r="70" fill="none" stroke={color} strokeWidth="1" />
      <circle cx="320" cy="-10" r="110" fill="none" stroke={color} strokeWidth="1" />
      <circle cx="320" cy="-10" r="150" fill="none" stroke={color} strokeWidth="1" strokeDasharray="2 6" />
      <circle cx="10" cy="215" r="60" fill="none" stroke={color} strokeWidth="1" />
    </svg>
  )
}
