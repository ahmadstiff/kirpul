# Setup dan frontend

Tab ini berisi semua yang dibutuhkan untuk membangun frontend Kirpul: instalasi dengan Bun, file konfigurasi, design token, entry dan route, i18n EN/ID, status transaksi, library, store, hooks, komponen bersama, dan IDL. Layar pengirim dan layar penerima ada di tab masing-masing. Semua kode di tab ini disalin dari repo `hackathon-longtail/kirpul` di project files (repo yang dibangun tiga thread kode pada 14 Des 2026), bukan dari kirpul-scaffold.

Dicek 14 Des 2026 malam di salinan repo itu: `bun install`, `bun run build`, `bun run test` (14 file, 82 tes lolos), `bun run test:api` (4 file, 79 tes lolos), `bun run typecheck:api`, `bunx oxlint` (0 error, 6 peringatan react only-export-components), dan `cargo check --tests` di `anchor/`. 16 tes program butuh hasil `anchor build` dan belum bisa dijalankan di sini. Belum dicek: deploy devnet, deploy Vercel, wallet asli, kamera, dan tampilan di perangkat.

## Instalasi dengan Bun

Toolchain: Bun 1.4.x, Rust 1.89.0, Agave 4.1.2, dan Anchor CLI 1.2.2 untuk program. Semua paket dipatok dengan `--exact`, sama persis dengan `package.json` repo. `@solana/web3.js` wajib 1.99.0 karena Anchor 1.2.2 dan wallet adapter belum mendukung web3.js versi baru.

```
bun create vite kirpul --template react-ts
cd kirpul
rm -rf src/assets src/App.css src/App.tsx public/vite.svg
bun add --exact @anchor-lang/core@1.2.2 @hono/zod-validator@0.9.1 @solana/spl-token@0.4.15 @solana/wallet-adapter-base@0.9.28 @solana/wallet-adapter-phantom@0.9.30 @solana/wallet-adapter-react@0.15.40 @solana/wallet-adapter-react-ui@0.9.40 @solana/wallet-adapter-solflare@0.6.34 @solana/web3.js@1.99.0 @tanstack/react-query@5.108.7 bs58@6.0.0 hono@5.0.3 jsqr@1.4.0 qrcode.react@4.2.0 react@19.3.1 react-dom@19.3.1 react-router@8.5.4 recharts@3.11.3 tweetnacl@1.0.3 zod@4.6.7 zustand@5.1.0
bun add --exact --dev @tailwindcss/vite@4.3.5 @tanstack/react-query-devtools@5.108.7 @types/bn.js@5.2.0 @types/bun@1.4.5 @types/node@26.6.12 @types/react@19.3.3 @types/react-dom@19.3.0 @vitejs/plugin-react@6.3.1 oxlint@1.97.0 tailwindcss@4.3.5 typescript@7.0.2 vite@8.4.2 vite-plugin-node-polyfills@0.28.0 vitest@5.1.2
cp .env.example .env.local   # program id dan mint USDT sudah terisi
bun run dev:all              # Vite (5173) + API Hono (8787)
```

Scan QR memakai `jsqr` 1.4.0 lewat hook `useQrScanner`: video kamera dibaca ke canvas lalu di-decode jsQR, dan file gambar QR bisa diunggah sebagai cadangan. Kamera hanya jalan di HTTPS (localhost boleh untuk dev). `@solana/wallet-adapter-react-ui` masih ada di package.json tapi tidak dipakai lagi, karena layar Connect dibuat sendiri; paket ini aman dihapus nanti.

Login email belum dipasang. Tombol email di layar Connect tampil nonaktif dengan teks "Soon". Rencananya ada di tab Login email (opsional).

Script di package.json: `dev`, `dev:api` (`bun --watch server/dev.ts`), `dev:all`, `build` (`tsc -b && vite build`), `test`, `typecheck`, `lint` (oxlint), `test:api`, `typecheck:api`, `test:all`, dan `idl:copy` (salin IDL dan types dari `anchor/target` ke `src/idl`).

## File konfigurasi

Salin persis.

### `package.json`

```
{
  "name": "kirpul",
  "private": true,
  "version": "0.0.0",
  "type": "module",
  "scripts": {
    "dev": "vite",
    "dev:api": "bun --watch server/dev.ts",
    "dev:all": "bun run --parallel dev dev:api",
    "build": "tsc -b && vite build",
    "preview": "vite preview",
    "test": "vitest run",
    "test:watch": "vitest",
    "typecheck": "tsc -b --noEmit",
    "lint": "oxlint",
    "test:api": "vitest run -c vitest.server.config.ts",
    "typecheck:api": "tsc --noEmit -p tsconfig.server.json",
    "test:all": "bun run test && bun run test:api",
    "idl:copy": "cp anchor/target/idl/kirpul_escrow.json src/idl/ && cp anchor/target/types/kirpul_escrow.ts src/idl/"
  },
  "dependencies": {
    "@anchor-lang/core": "1.2.2",
    "@hono/zod-validator": "0.9.1",
    "@solana/spl-token": "0.4.15",
    "@solana/wallet-adapter-base": "0.9.28",
    "@solana/wallet-adapter-phantom": "0.9.30",
    "@solana/wallet-adapter-react": "0.15.40",
    "@solana/wallet-adapter-react-ui": "0.9.40",
    "@solana/wallet-adapter-solflare": "0.6.34",
    "@solana/web3.js": "1.99.0",
    "@tanstack/react-query": "5.108.7",
    "bs58": "6.0.0",
    "hono": "5.0.3",
    "jsqr": "1.4.0",
    "qrcode.react": "4.2.0",
    "react": "19.3.1",
    "react-dom": "19.3.1",
    "react-router": "8.5.4",
    "recharts": "3.11.3",
    "tweetnacl": "1.0.3",
    "zod": "4.6.7",
    "zustand": "5.1.0"
  },
  "devDependencies": {
    "@tailwindcss/vite": "4.3.5",
    "@tanstack/react-query-devtools": "5.108.7",
    "@types/bn.js": "5.2.0",
    "@types/bun": "1.4.5",
    "@types/node": "26.6.12",
    "@types/react": "19.3.3",
    "@types/react-dom": "19.3.0",
    "@vitejs/plugin-react": "6.3.1",
    "oxlint": "1.97.0",
    "tailwindcss": "4.3.5",
    "typescript": "7.0.2",
    "vite": "8.4.2",
    "vite-plugin-node-polyfills": "0.28.0",
    "vitest": "5.1.2"
  }
}
```

### `vite.config.ts`

```
/// <reference types="vitest/config" />
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { nodePolyfills } from 'vite-plugin-node-polyfills'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    // @solana/web3.js v1 dan @anchor-lang/core memakai Buffer, process, global.
    nodePolyfills({
      include: ['buffer', 'process', 'crypto', 'stream', 'util'],
      globals: { Buffer: true, global: true, process: true },
      protocolImports: true,
    }),
  ],
  server: {
    port: 5173,
    proxy: {
      // Hono dev server (bun --watch server/dev.ts) berjalan di 8787.
      '/api': { target: 'http://localhost:8787', changeOrigin: true },
    },
  },
  preview: {
    proxy: {
      '/api': { target: 'http://localhost:8787', changeOrigin: true },
    },
  },
  build: {
    target: 'es2022',
    sourcemap: false,
    chunkSizeWarningLimit: 1500,
  },
  test: {
    environment: 'node',
    include: ['src/**/*.test.ts'],
  },
})
```

### `tsconfig.json`

```
{
  "files": [],
  "references": [
    { "path": "./tsconfig.app.json" },
    { "path": "./tsconfig.node.json" }
  ]
}
```

### `tsconfig.app.json`

```
{
  "compilerOptions": {
    "tsBuildInfoFile": "./node_modules/.tmp/tsconfig.app.tsbuildinfo",
    "target": "es2023",
    "lib": ["ES2023", "DOM"],
    "module": "esnext",
    "types": ["vite/client"],
    "allowArbitraryExtensions": true,
    "skipLibCheck": true,

    /* Bundler mode */
    "moduleResolution": "bundler",
    "allowImportingTsExtensions": true,
    "verbatimModuleSyntax": true,
    "moduleDetection": "force",
    "noEmit": true,
    "jsx": "react-jsx",

    /* Linting */
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "erasableSyntaxOnly": true,
    "noFallthroughCasesInSwitch": true
  },
  "include": ["src"]
}
```

### `tsconfig.node.json`

```
{
  "compilerOptions": {
    "tsBuildInfoFile": "./node_modules/.tmp/tsconfig.node.tsbuildinfo",
    "target": "es2023",
    "lib": ["ES2023"],
    "types": ["node"],
    "skipLibCheck": true,

    /* Bundler mode */
    "module": "nodenext",
    "allowImportingTsExtensions": true,
    "verbatimModuleSyntax": true,
    "moduleDetection": "force",
    "noEmit": true,

    /* Linting */
    "noUnusedLocals": true,
    "noUnusedParameters": true,
    "erasableSyntaxOnly": true,
    "noFallthroughCasesInSwitch": true
  },
  "include": ["vite.config.ts"]
}
```

### `tsconfig.server.json`

```
{
  "compilerOptions": {
    "target": "ES2022",
    "lib": ["ES2022", "DOM", "DOM.Iterable"],
    "module": "preserve",
    "moduleResolution": "bundler",
    "types": ["bun"],
    "strict": true,
    "noUncheckedIndexedAccess": true,
    "noEmit": true,
    "skipLibCheck": true,
    "resolveJsonModule": true,
    "verbatimModuleSyntax": true,
    "isolatedModules": true
  },
  "include": ["server", "api", "vitest.server.config.ts"]
}
```

### `vitest.server.config.ts`

```
import { defineConfig } from 'vitest/config'

export default defineConfig({
  test: {
    include: ['server/test/**/*.test.ts'],
    environment: 'node',
  },
})
```

### `.oxlintrc.json`

```
{
  "$schema": "./node_modules/oxlint/configuration_schema.json",
  "plugins": ["react", "typescript", "oxc"],
  "rules": {
    "react/rules-of-hooks": "error",
    "react/only-export-components": ["warn", { "allowConstantExport": true }]
  }
}
```

### `index.html`

```
<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <link rel="icon" type="image/svg+xml" href="/favicon.svg" />
    <link rel="apple-touch-icon" href="/apple-touch-icon.png" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
    <meta name="theme-color" content="#F6F7F7" />
    <meta name="description" content="Send USDC or USDT home with a claim link. Your family sees the value in rupiah." />
    <link rel="preconnect" href="https://fonts.googleapis.com" />
    <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
    <link
      href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@400;500;600&family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap"
      rel="stylesheet"
    />
    <title>Kirpul, send money home</title>
  </head>
  <body>
    <div id="root"></div>
    <script type="module" src="/src/main.tsx"></script>
  </body>
</html>
```

### `vercel.json`

```
{
  "$schema": "https://openapi.vercel.sh/vercel.json",
  "bunVersion": "1.4.x",
  "framework": "vite",
  "installCommand": "bun install",
  "buildCommand": "bun run build",
  "outputDirectory": "dist",
  "regions": [
    "sin1"
  ],
  "functions": {
    "api/server.ts": {
      "maxDuration": 60
    }
  },
  "rewrites": [
    {
      "source": "/api/:path*",
      "destination": "/api/server?__path=:path*"
    },
    {
      "source": "/((?!api/).*)",
      "destination": "/index.html"
    }
  ]
}
```

### `.env.example`

```
# Browser (VITE_*): ikut ke bundle, JANGAN isi rahasia di sini.
VITE_SOLANA_RPC_URL=https://api.devnet.solana.com
VITE_PROGRAM_ID=GyCPwKaKJKWot8RSYxexAj7ATS5iKNV7XCXqr9ZzcXjN
VITE_USDC_MINT=4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU
VITE_RELAYER_PUBKEY=
# Mint USDT uji Kirpul di devnet (token kedua, sama dengan USDT_MINT di program). Kosong = hanya USDC.
VITE_USDT_MINT=9S3jmWL5sfXAM23sNApzkU2oZu2XCVwvhUkKxd8fjF1L

# Server (Vercel env, tidak pernah ke browser)
CG_DEMO_API_KEY=
RELAYER_SECRET_KEY=
HELIUS_RPC_URL=
PROGRAM_ID=GyCPwKaKJKWot8RSYxexAj7ATS5iKNV7XCXqr9ZzcXjN
USDC_MINT=4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU
# Opsional, harus sama dengan VITE_USDT_MINT. Kosong = relay dan saldo hanya USDC.
USDT_MINT=9S3jmWL5sfXAM23sNApzkU2oZu2XCVwvhUkKxd8fjF1L
```

### `.gitignore`

```
# Logs
logs
*.log
npm-debug.log*
yarn-debug.log*
yarn-error.log*
pnpm-debug.log*
lerna-debug.log*

node_modules
dist
dist-ssr
*.local

# Editor directories and files
.vscode/*
!.vscode/extensions.json
.idea
.DS_Store
*.suo
*.ntvs*
*.njsproj
*.sln
*.sw?

.env
.env.local

# Anchor
anchor/target/
anchor/.anchor/
*.keypair.json
relayer.json
```

### `src/vite-env.d.ts`

```
/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_SOLANA_RPC_URL: string
  readonly VITE_PROGRAM_ID: string
  readonly VITE_USDC_MINT: string
  readonly VITE_RELAYER_PUBKEY: string
  readonly VITE_USDT_MINT: string
}

interface ImportMeta {
  readonly env: ImportMetaEnv
}
```

## Brand dan aset

Logo dibuat di thread desain (sumbernya di project files `hackathon-longtail/kirpul-brand/`). Isi `public/` di repo:

```
public/apple-touch-icon.png
public/brand/kirpul-logo-light.svg
public/brand/kirpul-mark-dark.svg
public/brand/kirpul-mark.svg
public/exchanges/indodax.png
public/exchanges/reku.png
public/exchanges/tokocrypto.png
public/favicon.svg
public/icons.svg
public/kirpul-icon-192.png
public/kirpul-icon-512.png
public/tokens/usdt.png
```

Logo exchange (Indodax, Tokocrypto, Reku) sudah berupa PNG di `public/exchanges/`, dan ikon USDT di `public/tokens/usdt.png`.

## Design token

Semua warna, radius, bayangan, dan font desain v3 sebagai blok `@theme` Tailwind v4.

### `src/index.css`

```
@import "tailwindcss";

/* Token desain Kirpul v3 (canvas "Desain Kirpul", 14 Des 2026). */
@theme {
  --font-sans: "Plus Jakarta Sans", ui-sans-serif, system-ui, sans-serif;
  --font-mono: "JetBrains Mono", ui-monospace, monospace;

  --color-bg-top: #dceae3;
  --color-bg-mid: #eef4f1;
  --color-ground: #f6f7f7;
  --color-surface: #ffffff;
  --color-fog: #f0f3f2;
  --color-line: #e4e9e7;
  --color-ink: #111814;
  --color-ink-2: #3d4a44;
  --color-muted: #66726c;
  --color-nav-idle: #8a958f;
  --color-yel: #ebf441;
  --color-yel-soft: #f7fad0;
  --color-yel-ink: #4a5230;
  --color-green: #25473c;
  --color-green-m: #478b79;
  --color-mint: #acd0bf;
  --color-mint-soft: #e2efe8;
  --color-pos: #2b7a3b;
  --color-neg: #b3261e;
  --color-neg-soft: #fbe3e1;
  --color-amb-bg: #fcefd6;
  --color-amb: #7e4c00;

  --shadow-soft: 0 1px 2px rgba(37, 71, 60, 0.06), 0 10px 28px rgba(37, 71, 60, 0.07);
  --shadow-nav: 0 1px 2px rgba(37, 71, 60, 0.08), 0 16px 40px rgba(37, 71, 60, 0.16);
  --shadow-menu: 0 1px 2px rgba(37, 71, 60, 0.06), 0 12px 32px rgba(37, 71, 60, 0.14);
  --shadow-send: 0 10px 24px rgba(17, 24, 20, 0.28);

  --radius-card: 24px;
  --radius-frame: 30px;
  --radius-row: 18px;
  --radius-input: 16px;

  --container-mobile: 480px;
  --container-desktop: 1200px;

  --animate-shimmer: shimmer 1.4s ease-in-out infinite;
  --animate-spin-slow: spin 1.1s linear infinite;
  --animate-rise: rise 0.28s ease-out both;
  @keyframes shimmer {
    0% { background-position: -200% 0; }
    100% { background-position: 200% 0; }
  }
  @keyframes rise {
    from { transform: translateY(16px); opacity: 0; }
    to { transform: translateY(0); opacity: 1; }
  }
}

@layer base {
  html {
    background: var(--color-ground);
    color: var(--color-ink);
    font-family: var(--font-sans);
    -webkit-font-smoothing: antialiased;
    -webkit-tap-highlight-color: transparent;
  }
  body {
    margin: 0;
    min-height: 100dvh;
    font-size: 15px;
    line-height: 1.5;
    background: linear-gradient(180deg, var(--color-bg-top) 0%, var(--color-bg-mid) 34vh, var(--color-ground) 70vh);
    background-attachment: fixed;
  }
  button {
    cursor: pointer;
    font-family: inherit;
  }
  button:disabled {
    cursor: not-allowed;
  }
  :focus-visible {
    outline: 2px solid var(--color-green-m);
    outline-offset: 2px;
  }
}

@utility num {
  font-variant-numeric: tabular-nums;
}

/* Kotak abu berkilau untuk loading. */
@utility skeleton {
  background: linear-gradient(90deg, #e9eeec 25%, #f4f7f6 50%, #e9eeec 75%);
  background-size: 200% 100%;
  animation: var(--animate-shimmer);
  border-radius: 12px;
}

@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after {
    animation-duration: 0.01ms !important;
    animation-iteration-count: 1 !important;
    transition-duration: 0.01ms !important;
  }
}
```

## Entry dan route

`router.tsx` memuat semua layar secara lazy dengan tiga varian shell: `app` (sidebar desktop dan bottom nav mobile untuk Home, Activity, Analytics, Profile), `flow` (sidebar desktop tanpa bottom nav untuk Connect dan alur Send), dan `bare` (layar penuh untuk Welcome dan alur klaim).

### `src/main.tsx`

```
import './index.css'
import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { RouterProvider } from 'react-router/dom'
import { Providers } from './providers'
import { router } from './router'

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Providers>
      <RouterProvider router={router} />
    </Providers>
  </StrictMode>,
)
```

### `src/providers.tsx`

```
import { WalletAdapterNetwork } from '@solana/wallet-adapter-base'
import { PhantomWalletAdapter } from '@solana/wallet-adapter-phantom'
import { ConnectionProvider, WalletProvider } from '@solana/wallet-adapter-react'
import { SolflareWalletAdapter } from '@solana/wallet-adapter-solflare'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { ReactQueryDevtools } from '@tanstack/react-query-devtools'
import { type ReactNode, useMemo } from 'react'
import { env } from './lib/env'

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000, // default; tiap hook menimpa sesuai kontrak
      gcTime: 10 * 60_000,
      retry: 1,
      refetchOnWindowFocus: false, // dinyalakan per hook (balance, transfers)
    },
    mutations: { retry: 0 },
  },
})

export function Providers({ children }: { children: ReactNode }) {
  // Phantom dan Solflare juga mendukung Wallet Standard; adapter eksplisit membuat
  // keduanya tetap tampil walau belum terpasang. Backpack terdeteksi lewat Wallet Standard.
  const wallets = useMemo(
    () => [new PhantomWalletAdapter(), new SolflareWalletAdapter({ network: WalletAdapterNetwork.Devnet })],
    [],
  )
  return (
    <QueryClientProvider client={queryClient}>
      <ConnectionProvider endpoint={env.rpcUrl} config={{ commitment: 'confirmed' }}>
        <WalletProvider wallets={wallets} autoConnect>
          {children}
        </WalletProvider>
      </ConnectionProvider>
      {/* Otomatis kosong di build production (NODE_ENV=production). */}
      <ReactQueryDevtools initialIsOpen={false} buttonPosition="top-right" />
    </QueryClientProvider>
  )
}
```

### `src/router.tsx`

```
import { createBrowserRouter } from 'react-router'
import { AppShell } from './components/AppShell'

/** Halaman di-lazy-load agar bundle awal kecil. */
const page = (load: () => Promise<{ default: React.ComponentType }>) => async () => ({
  Component: (await load()).default,
})

/**
 * Tiga varian shell:
 * - app: sidebar desktop + bottom nav mobile (Home, Activity, Analytics, Profile)
 * - flow: sidebar desktop, tanpa bottom nav (alur Send, Connect)
 * - bare: layar penuh tanpa navigasi (Welcome, alur klaim penerima)
 */
export const router = createBrowserRouter([
  {
    element: <AppShell variant="app" />,
    children: [
      { path: '/', lazy: page(() => import('./routes/Home')) },
      { path: '/activity', lazy: page(() => import('./routes/Activity')) },
      { path: '/analytics', lazy: page(() => import('./routes/Analytics')) },
      { path: '/profile', lazy: page(() => import('./routes/Profile')) },
    ],
  },
  {
    element: <AppShell variant="flow" />,
    children: [
      { path: '/connect', lazy: page(() => import('./routes/Connect')) },
      { path: '/send', lazy: page(() => import('./routes/SendToken')) },
      { path: '/send/recipient', lazy: page(() => import('./routes/SendRecipient')) },
      { path: '/send/address', lazy: page(() => import('./routes/SendAddress')) },
      { path: '/send/scan', lazy: page(() => import('./routes/SendScan')) },
      { path: '/send/amount', lazy: page(() => import('./routes/SendAmount')) },
      { path: '/send/review', lazy: page(() => import('./routes/SendReview')) },
      { path: '/send/share/:pda', lazy: page(() => import('./routes/SendShare')) },
    ],
  },
  {
    element: <AppShell variant="bare" />,
    children: [
      { path: '/welcome', lazy: page(() => import('./routes/Welcome')) },
      { path: '/c/:pda', lazy: page(() => import('./routes/Claim')) },
      { path: '/c/:pda/cashout', lazy: page(() => import('./routes/ClaimCashout')) },
      { path: '/c/:pda/destination', lazy: page(() => import('./routes/ClaimDestination')) },
      { path: '/c/:pda/success', lazy: page(() => import('./routes/ClaimSuccess')) },
      { path: '*', lazy: page(() => import('./routes/NotFound')) },
    ],
  },
])
```

## i18n EN/ID

Modul sendiri tanpa library (`src/lib/i18n.ts`): kamus bertipe lewat `defineDict`, bahasa disimpan di perangkat. Kamus layar pengirim dan penerima ada di tab masing-masing; di sini kamus bersama.

### `src/lib/i18n.ts`

```
import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'

/**
 * Bahasa UI: English default (desain v3), tombol EN/ID di Profile dan sidebar desktop.
 * Tiap layar punya kamus sendiri lewat defineDict, supaya file tidak saling bentrok.
 */
export type Lang = 'en' | 'id'

type LangState = { lang: Lang; setLang: (lang: Lang) => void }

const initialLang = (): Lang => {
  if (typeof navigator !== 'undefined' && navigator.language?.toLowerCase().startsWith('id')) return 'id'
  return 'en'
}

export const useLang = create<LangState>()(
  persist(
    (set) => ({
      lang: initialLang(),
      setLang: (lang) => {
        if (typeof document !== 'undefined') document.documentElement.lang = lang
        set({ lang })
      },
    }),
    { name: 'kirpul-lang', version: 1, storage: createJSONStorage(() => localStorage) },
  ),
)

/** Locale Intl untuk angka dan tanggal sesuai bahasa UI. */
export const localeOf = (lang: Lang) => (lang === 'id' ? 'id-ID' : 'en-US')
export const currentLocale = () => localeOf(useLang.getState().lang)

export type Vars = Record<string, string | number>

/** Kamus dua bahasa. Kunci bahasa id wajib sama dengan en (dicek TypeScript). */
export function defineDict<const T extends Record<string, string>>(d: {
  en: T
  id: { [K in keyof T]: string }
}) {
  return d
}

export function interpolate(text: string, vars?: Vars) {
  if (!vars) return text
  return text.replace(/\{(\w+)\}/g, (_, k: string) => (k in vars ? String(vars[k]) : `{${k}}`))
}

/**
 * const t = useT(dict); t('title'); t('left', { n: 3 })
 * Komponen ikut render ulang saat bahasa diganti.
 */
export function useT<T extends Record<string, string>>(dict: { en: T; id: { [K in keyof T]: string } }) {
  const lang = useLang((s) => s.lang)
  return (key: keyof T & string, vars?: Vars) => interpolate(dict[lang][key] ?? dict.en[key], vars)
}
```

### `src/i18n/common.ts`

```
import { defineDict } from '../lib/i18n'

/** Teks bersama: nav, status, tombol umum, tahap transaksi. */
export const common = defineDict({
  en: {
    navHome: 'Home',
    navActivity: 'Activity',
    navSend: 'Send',
    navAnalytics: 'Analytics',
    navProfile: 'Profile',
    navMain: 'Main',
    back: 'Back',
    close: 'Close',
    copy: 'Copy',
    copied: 'Copied',
    retry: 'Try again',
    cancel: 'Cancel',
    continue: 'Continue',
    done: 'Done',
    seeAll: 'See all',
    language: 'Language',
    dataBy: 'Data by CoinGecko API',
    devnet: 'Solana Devnet',
    statusWaiting: 'Waiting',
    statusClaimed: 'Claimed',
    statusExpired: 'Expired',
    statusRefunded: 'Refunded',
    statusSent: 'Sent',
    daysLeft: '{n} days left',
    dayLeft: '1 day left',
    hoursLeft: 'Under a day left',
    noName: 'Recipient',
    toWallet: 'To {addr}',
    connectWallet: 'Connect wallet',
    loadError: "Couldn't load this. Check your connection.",
    txSigning: 'Confirm in your wallet',
    txSigningSub: 'Approve the transaction in {wallet}.',
    txSending: 'Sending to Solana',
    txSendingSub: 'Your transaction is on its way.',
    txConfirming: 'Confirming',
    txConfirmingSub: 'Waiting for the network to confirm. This usually takes a few seconds.',
    txSuccess: 'Done',
    txSuccessSub: 'Your transaction is confirmed.',
    txRejected: 'You cancelled the request',
    txRejectedSub: 'Nothing was sent. You can try again when ready.',
    txExpired: 'The request timed out',
    txExpiredSub: 'The network did not confirm it in time. Nothing was sent. Try again.',
    txFailed: 'Something went wrong',
    txFailedSub: 'The transaction did not go through.',
    viewExplorer: 'View on Solana Explorer',
    stepSign: 'Sign',
    stepSend: 'Send',
    stepConfirm: 'Confirm',
  },
  id: {
    navHome: 'Beranda',
    navActivity: 'Aktivitas',
    navSend: 'Kirim',
    navAnalytics: 'Analitik',
    navProfile: 'Profil',
    navMain: 'Utama',
    back: 'Kembali',
    close: 'Tutup',
    copy: 'Salin',
    copied: 'Tersalin',
    retry: 'Coba lagi',
    cancel: 'Batal',
    continue: 'Lanjut',
    done: 'Selesai',
    seeAll: 'Lihat semua',
    language: 'Bahasa',
    dataBy: 'Data dari CoinGecko API',
    devnet: 'Solana Devnet',
    statusWaiting: 'Menunggu',
    statusClaimed: 'Diklaim',
    statusExpired: 'Kedaluwarsa',
    statusRefunded: 'Ditarik',
    statusSent: 'Terkirim',
    daysLeft: 'Sisa {n} hari',
    dayLeft: 'Sisa 1 hari',
    hoursLeft: 'Sisa kurang dari sehari',
    noName: 'Penerima',
    toWallet: 'Ke {addr}',
    connectWallet: 'Hubungkan wallet',
    loadError: 'Gagal memuat. Periksa koneksi internet.',
    txSigning: 'Konfirmasi di wallet',
    txSigningSub: 'Setujui transaksi di {wallet}.',
    txSending: 'Mengirim ke Solana',
    txSendingSub: 'Transaksi sedang dikirim.',
    txConfirming: 'Menunggu konfirmasi',
    txConfirmingSub: 'Jaringan sedang mengonfirmasi. Biasanya beberapa detik.',
    txSuccess: 'Berhasil',
    txSuccessSub: 'Transaksi sudah terkonfirmasi.',
    txRejected: 'Permintaan dibatalkan',
    txRejectedSub: 'Tidak ada yang terkirim. Coba lagi kapan saja.',
    txExpired: 'Waktu permintaan habis',
    txExpiredSub: 'Jaringan tidak sempat mengonfirmasi. Tidak ada yang terkirim. Coba lagi.',
    txFailed: 'Ada yang salah',
    txFailedSub: 'Transaksi tidak berhasil.',
    viewExplorer: 'Lihat di Solana Explorer',
    stepSign: 'Tanda tangan',
    stepSend: 'Kirim',
    stepConfirm: 'Konfirmasi',
  },
})
```

### `src/i18n/tokenSelect.ts`

```
import { defineDict } from '../lib/i18n'

export const tokenSelectDict = defineDict({
  en: { chooseToken: 'Choose token', balance: 'Balance', soon: 'Not on devnet yet' },
  id: { chooseToken: 'Pilih token', balance: 'Saldo', soon: 'Belum ada di devnet' },
})
```

## Status transaksi dan loading

Semua transaksi dari wallet (kirim lewat link, kirim ke wallet, refund) memakai `useTxMutation`, yang melaporkan tahap ke `TxProgress`. Klaim memakai relay dan tahapnya diatur di `useClaim`.

| Tahap | Teks EN | Teks ID |
| --- | --- | --- |
| signing | Confirm in your wallet. Approve the transaction in {wallet}. | Konfirmasi di wallet. Setujui transaksi di {wallet}. |
| sending | Sending to Solana. Your transaction is on its way. | Mengirim ke Solana. Transaksi sedang dikirim. |
| confirming | Confirming. Waiting for the network to confirm. This usually takes a few seconds. Ada link View on Solana Explorer | Menunggu konfirmasi. Jaringan sedang mengonfirmasi. Biasanya beberapa detik. Ada link Lihat di Solana Explorer |
| success | Done. Your transaction is confirmed. | Berhasil. Transaksi sudah terkonfirmasi. |
| rejected | You cancelled the request. Nothing was sent. | Permintaan dibatalkan. Tidak ada yang terkirim. |
| expired | The request timed out. Nothing was sent. Try again. | Waktu permintaan habis. Tidak ada yang terkirim. Coba lagi. |
| failed | Something went wrong. The transaction did not go through. | Ada yang salah. Transaksi tidak berhasil. |

`classifyTxError` di `src/lib/txStage.ts` memetakan error wallet, web3.js, dan relay ke rejected, expired, atau failed. Setelah konfirmasi `confirmed`, `useTxMutation` menjalankan `invalidateQueries` untuk semua key yang terdampak, termasuk `['portfolio', owner]`.

## Library

Fungsi murni dan helper. `program.ts` (dan testnya) dimiliki thread program: berisi `createTransferIx({ mint })`, `claimIx`, `refundIx`, `PROGRAM_USDC_MINT`, `PROGRAM_USDT_MINT`, `mintOfAsset`, `assetOfMint`, dan `isAllowedMint`.

### `src/lib/api.ts`

```
import type { CashoutAsset, Currency } from './queryKeys'

/** Bentuk respons /api sesuai kontrak. */
export type PricesResponse = {
  currency: Currency
  usdcInLocal: number
  usdcInIdr: number
  /** null bila CoinGecko tidak mengirim harga tether. */
  usdtInLocal: number | null
  usdtInIdr: number | null
  lastUpdatedAt: number
  source: 'CoinGecko API'
  attribution?: Attribution
}

/** Atribusi dari backend, tampilkan dekat data. */
export type Attribution = { text: string; url: string }
export type ChartResponse = {
  vsCurrency: 'idr'
  days: 30
  points: [number, number][]
  average: number
  latest: number
  deltaPct: number
  source: 'CoinGecko API'
}
export type CashoutRow = {
  exchangeId: string
  exchangeName: string
  last: number
  volume24h: number
  spreadPct: number | null
  trustScore: 'green' | 'yellow' | 'red' | null
  tradeUrl: string | null
  lastTradedAt: string | null
}
/** Exchange yang tidak terdaftar di CoinGecko (mis. Reku): tanpa kurs live. */
export type NotListedExchange = { id: string; name: string; reason: 'NOT_ON_COINGECKO' }
export type CashoutResponse = {
  asset: CashoutAsset
  target: 'IDR'
  updatedAt: number
  rows: CashoutRow[]
  /** Exchange featured yang saat ini tanpa pasangan IDR aktif. */
  missing?: string[]
  notListed?: NotListedExchange[]
  source: 'CoinGecko API'
}

export type PortfolioResponse = {
  owner: string
  tokens: { asset: CashoutAsset; mint: string; ata: string; amountBase: string; amount: number; priceIdr: number | null; valueIdr: number | null }[]
  totalIdr: number | null
  pricesAvailable: boolean
  priceUpdatedAt: number | null
  source: 'CoinGecko API'
}
export type RelayError =
  | 'INVALID_BODY'
  | 'INVALID_TX'
  | 'WRONG_FEE_PAYER'
  | 'FORBIDDEN_INSTRUCTION'
  | 'NOT_OPEN'
  | 'EXPIRED'
  | 'SIMULATION_FAILED'
  | 'RPC_ERROR'

export class ApiError extends Error {
  readonly status: number
  readonly code: string
  readonly body: unknown
  constructor(status: number, code: string, body: unknown) {
    super(code)
    this.status = status
    this.code = code
    this.body = body
  }
}

export async function getJson<T>(path: string, signal?: AbortSignal): Promise<T> {
  const res = await fetch(path, { signal, headers: { accept: 'application/json' } })
  const body = await res.json().catch(() => null)
  if (!res.ok) throw new ApiError(res.status, (body as { error?: string } | null)?.error ?? 'HTTP_ERROR', body)
  return body as T
}

export async function postJson<T>(path: string, data: unknown): Promise<T> {
  const res = await fetch(path, {
    method: 'POST',
    headers: { 'content-type': 'application/json', accept: 'application/json' },
    body: JSON.stringify(data),
    cache: 'no-store',
  })
  const body = await res.json().catch(() => null)
  if (!res.ok) throw new ApiError(res.status, (body as { error?: string } | null)?.error ?? 'HTTP_ERROR', body)
  return body as T
}

/** Pesan ramah untuk kode error relay. */
export const relayErrorMessage: Record<RelayError | 'HTTP_ERROR', string> = {
  INVALID_BODY: 'Permintaan klaim tidak lengkap.',
  INVALID_TX: 'Transaksi klaim tidak valid.',
  WRONG_FEE_PAYER: 'Konfigurasi relayer tidak cocok. Coba muat ulang halaman.',
  FORBIDDEN_INSTRUCTION: 'Transaksi berisi instruksi yang tidak diizinkan.',
  NOT_OPEN: 'Kiriman ini sudah diklaim atau ditarik kembali.',
  EXPIRED: 'Masa klaim sudah lewat.',
  SIMULATION_FAILED: 'Simulasi transaksi gagal. Coba lagi sebentar.',
  RPC_ERROR: 'Jaringan Solana sedang sibuk. Coba lagi.',
  HTTP_ERROR: 'Terjadi kesalahan. Coba lagi.',
}
```

### `src/lib/env.ts`

```
import { PublicKey } from '@solana/web3.js'
import { z } from 'zod'
import idl from '../idl/kirpul_escrow.json'

/**
 * Hanya nilai VITE_* yang boleh dibaca di browser. Semua ikut ke bundle,
 * jadi tidak ada rahasia di sini.
 */
const schema = z.object({
  VITE_SOLANA_RPC_URL: z.string().url().default('https://api.devnet.solana.com'),
  // Kosong berarti pakai address dari IDL (berguna sebelum `anchor keys sync`).
  VITE_PROGRAM_ID: z.string().optional().default(''),
  VITE_USDC_MINT: z.string().default('4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU'),
  VITE_RELAYER_PUBKEY: z.string().optional().default(''),
  // Kosong berarti USDT belum tersedia di devnet: pilihan USDT tampil nonaktif.
  VITE_USDT_MINT: z.string().optional().default(''),
})

const raw = schema.parse({
  VITE_SOLANA_RPC_URL: import.meta.env.VITE_SOLANA_RPC_URL || undefined,
  VITE_PROGRAM_ID: import.meta.env.VITE_PROGRAM_ID || undefined,
  VITE_USDC_MINT: import.meta.env.VITE_USDC_MINT || undefined,
  VITE_RELAYER_PUBKEY: import.meta.env.VITE_RELAYER_PUBKEY || undefined,
  VITE_USDT_MINT: import.meta.env.VITE_USDT_MINT || undefined,
})

function toKey(value: string, name: string): PublicKey | null {
  if (!value) return null
  try {
    return new PublicKey(value)
  } catch {
    console.warn(`[env] ${name} bukan public key yang valid: ${value}`)
    return null
  }
}

export const env = {
  rpcUrl: raw.VITE_SOLANA_RPC_URL,
  programId: toKey(raw.VITE_PROGRAM_ID, 'VITE_PROGRAM_ID') ?? new PublicKey(idl.address),
  usdcMint: toKey(raw.VITE_USDC_MINT, 'VITE_USDC_MINT')!,
  /** null bila USDT devnet belum disetel. */
  usdtMint: toKey(raw.VITE_USDT_MINT, 'VITE_USDT_MINT'),
  /** null bila belum diisi. Klaim tanpa wallet butuh nilai ini. */
  relayerPubkey: toKey(raw.VITE_RELAYER_PUBKEY, 'VITE_RELAYER_PUBKEY'),
  cluster: 'devnet' as const,
  usdcDecimals: 6,
  /** Batas demo, sama dengan program: 100 USDC. */
  maxAmountBase: 100_000_000n,
} as const

export const explorerTx = (sig: string) => `https://explorer.solana.com/tx/${sig}?cluster=devnet`
export const explorerAddress = (addr: string) =>
  `https://explorer.solana.com/address/${addr}?cluster=devnet`
```

### `src/lib/format.test.ts`

```
import { describe, expect, it } from 'vitest'
import { parseLocalNumber, toBase, shortAddress } from './format'

describe('parseLocalNumber', () => {
  it('reads dot and comma decimals', () => {
    expect(parseLocalNumber('64.10')).toBe(64.1)
    expect(parseLocalNumber('64,10')).toBe(64.1)
  })
  it('reads mixed separators', () => {
    expect(parseLocalNumber('1.234,56')).toBe(1234.56)
    expect(parseLocalNumber('1,234.56')).toBe(1234.56)
  })
  it('reads repeated thousands', () => {
    expect(parseLocalNumber('1.000.000')).toBe(1000000)
  })
  it('returns 0 for junk', () => {
    expect(parseLocalNumber('')).toBe(0)
    expect(parseLocalNumber('abc')).toBe(0)
  })
})

describe('toBase', () => {
  it('avoids float drift', () => {
    expect(toBase(64.1)).toBe(64_100_000n)
    expect(toBase(0.29)).toBe(290_000n)
  })
})

describe('shortAddress', () => {
  it('shortens', () => {
    expect(shortAddress('7xKpAAAABBBBCCCC9f2A')).toBe('7xKp…9f2A')
  })
})
```

### `src/lib/format.ts`

```
import { currentLocale } from './i18n'

/**
 * Format angka mengikuti bahasa UI: EN "Rp 1,038,420" dan "$1,284.50", ID "Rp 1.038.420".
 * Pakai class `num` (tabular-nums) di tempat angka tampil.
 */
const cache = new Map<string, Intl.NumberFormat>()
function nf(key: string, opts: Intl.NumberFormatOptions) {
  const loc = currentLocale()
  const k = `${loc}|${key}`
  let f = cache.get(k)
  if (!f) {
    f = new Intl.NumberFormat(loc, opts)
    cache.set(k, f)
  }
  return f
}

/** "Rp 1,038,420" */
export const formatRp = (value: number) => `Rp ${nf('idr', { maximumFractionDigits: 0 }).format(Math.round(value))}`

/** "64.10 USDC" */
export const formatToken = (value: number, symbol = 'USDC') =>
  `${nf('t2', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value)} ${symbol}`

/** Nama lama, tetap dipakai beberapa layar. */
export const formatUsdc = formatToken

/** "1,284.50" tanpa simbol. */
export const formatAmount = (value: number) =>
  nf('t2', { minimumFractionDigits: 2, maximumFractionDigits: 2 }).format(value)

/** "$1,284.50" (stablecoin dianggap 1 USD). */
export const formatUsd = (value: number) => `$${formatAmount(value)}`

/** Dari base unit (6 desimal) ke angka UI. */
export const fromBase = (base: bigint | number | string, decimals = 6) => Number(BigInt(base)) / 10 ** decimals

/** Dari angka UI ke base unit, dibulatkan ke bawah. */
export const toBase = (ui: number, decimals = 6) => BigInt(Math.floor(Math.round(ui * 10 ** (decimals + 2)) / 100))

/** "0.8%" */
export const formatPct = (value: number) =>
  `${nf('p1', { minimumFractionDigits: 1, maximumFractionDigits: 1 }).format(Math.abs(value))}%`

/** "HKD 500" */
export const formatLocal = (value: number, currency: string) =>
  `${currency} ${nf('l2', { maximumFractionDigits: 2 }).format(value)}`

/** "123.5K" untuk volume 24 jam. */
export const formatCompact = (value: number) =>
  nf('c1', { notation: 'compact', maximumFractionDigits: 1 }).format(value)

/**
 * Parse input nominal. Koma atau titik dipakai sebagai desimal.
 * Bila keduanya ada, yang terakhir adalah desimal ("1.234,56" dan "1,234.56" = 1234.56).
 * Bila satu jenis muncul lebih dari sekali, itu pemisah ribuan ("1.000.000").
 */
export function parseLocalNumber(input: string): number {
  const clean = input.replace(/\s/g, '')
  if (!clean) return 0
  let normalized = clean
  const lastComma = clean.lastIndexOf(',')
  const lastDot = clean.lastIndexOf('.')
  if (lastComma >= 0 && lastDot >= 0) {
    const dec = lastComma > lastDot ? ',' : '.'
    const thou = dec === ',' ? '.' : ','
    normalized = clean.split(thou).join('').replace(dec, '.')
  } else {
    const sep = lastComma >= 0 ? ',' : lastDot >= 0 ? '.' : null
    if (sep) {
      const parts = clean.split(sep)
      normalized = parts.length > 2 ? parts.join('') : parts.join('.')
    }
  }
  const n = Number(normalized)
  return Number.isFinite(n) ? n : 0
}

/** "2 min ago" / "2 menit lalu" dari unix detik. */
export function timeAgo(unixSeconds: number, now = Date.now()): string {
  const diff = Math.max(0, Math.round(now / 1000 - unixSeconds))
  const rtf = new Intl.RelativeTimeFormat(currentLocale(), { numeric: 'auto' })
  if (diff < 60) return rtf.format(0, 'second')
  if (diff < 3600) return rtf.format(-Math.floor(diff / 60), 'minute')
  if (diff < 86400) return rtf.format(-Math.floor(diff / 3600), 'hour')
  return rtf.format(-Math.floor(diff / 86400), 'day')
}

/** "Dec 12" / "12 Des" */
export const formatShortDate = (unixSeconds: number) =>
  new Intl.DateTimeFormat(currentLocale(), { day: 'numeric', month: 'short' }).format(new Date(unixSeconds * 1000))

/** "Dec 12, 2026" / "12 Des 2026" */
export const formatDate = (unixSeconds: number) =>
  new Intl.DateTimeFormat(currentLocale(), { day: 'numeric', month: 'short', year: 'numeric' }).format(
    new Date(unixSeconds * 1000),
  )

/** "7xKp…9f2A" */
export const shortAddress = (addr: string, head = 4, tail = 4) =>
  addr.length <= head + tail + 1 ? addr : `${addr.slice(0, head)}…${addr.slice(-tail)}`
```

### `src/lib/i18n.ts`

```
import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'

/**
 * Bahasa UI: English default (desain v3), tombol EN/ID di Profile dan sidebar desktop.
 * Tiap layar punya kamus sendiri lewat defineDict, supaya file tidak saling bentrok.
 */
export type Lang = 'en' | 'id'

type LangState = { lang: Lang; setLang: (lang: Lang) => void }

const initialLang = (): Lang => {
  if (typeof navigator !== 'undefined' && navigator.language?.toLowerCase().startsWith('id')) return 'id'
  return 'en'
}

export const useLang = create<LangState>()(
  persist(
    (set) => ({
      lang: initialLang(),
      setLang: (lang) => {
        if (typeof document !== 'undefined') document.documentElement.lang = lang
        set({ lang })
      },
    }),
    { name: 'kirpul-lang', version: 1, storage: createJSONStorage(() => localStorage) },
  ),
)

/** Locale Intl untuk angka dan tanggal sesuai bahasa UI. */
export const localeOf = (lang: Lang) => (lang === 'id' ? 'id-ID' : 'en-US')
export const currentLocale = () => localeOf(useLang.getState().lang)

export type Vars = Record<string, string | number>

/** Kamus dua bahasa. Kunci bahasa id wajib sama dengan en (dicek TypeScript). */
export function defineDict<const T extends Record<string, string>>(d: {
  en: T
  id: { [K in keyof T]: string }
}) {
  return d
}

export function interpolate(text: string, vars?: Vars) {
  if (!vars) return text
  return text.replace(/\{(\w+)\}/g, (_, k: string) => (k in vars ? String(vars[k]) : `{${k}}`))
}

/**
 * const t = useT(dict); t('title'); t('left', { n: 3 })
 * Komponen ikut render ulang saat bahasa diganti.
 */
export function useT<T extends Record<string, string>>(dict: { en: T; id: { [K in keyof T]: string } }) {
  const lang = useLang((s) => s.lang)
  return (key: keyof T & string, vars?: Vars) => interpolate(dict[lang][key] ?? dict.en[key], vars)
}
```

### `src/lib/link.test.ts`

```
import { Keypair } from '@solana/web3.js'
import { describe, expect, it } from 'vitest'
import { buildClaimLink, maskClaimLink, newClaimSeed, parseClaimLink, seedMatches, transferPda } from './link'

const programId = Keypair.generate().publicKey

describe('link klaim', () => {
  it('build lalu parse menghasilkan data yang sama', () => {
    const seed = newClaimSeed()
    const claim = Keypair.fromSeed(seed)
    const pda = transferPda(claim.publicKey, programId)
    const url = buildClaimLink({
      siteOrigin: 'https://kirpul.example/',
      pda,
      seed,
      recipientName: 'Ibu Sumiati',
      senderName: 'Sari & Dewi',
      origin: 'Hong Kong',
      message: 'Untuk sekolah adik #1 ya, 100%',
    })
    expect(url.startsWith(`https://kirpul.example/c/${pda.toBase58()}#k=`)).toBe(true)
    const parsed = parseClaimLink(url)
    expect(parsed.pda.equals(pda)).toBe(true)
    expect([...parsed.seed]).toEqual([...seed])
    expect(parsed.recipientName).toBe('Ibu Sumiati')
    expect(parsed.senderName).toBe('Sari & Dewi')
    expect(parsed.origin).toBe('Hong Kong')
    expect(parsed.message).toBe('Untuk sekolah adik #1 ya, 100%')
    expect(seedMatches(parsed, claim.publicKey)).toBe(true)
    expect(maskClaimLink(url)).toContain('k=••••••')
  })

  it('menolak link tanpa k', () => {
    const pda = Keypair.generate().publicKey
    expect(() => parseClaimLink(`https://x.y/c/${pda.toBase58()}#n=a`)).toThrow()
  })
})
```

### `src/lib/link.ts`

```
import { Keypair, PublicKey } from '@solana/web3.js'
import bs58 from 'bs58'

/**
 * Format link klaim (kontrak):
 * https://<domain>/c/<transferPda base58>#k=<claimSeed bs58, 32 byte>&n=<penerima>&s=<pengirim>&o=<asal>&m=<pesan>
 * n/s/o/m di-encodeURIComponent. Fragment (#...) tidak pernah dikirim ke server.
 */
export type ClaimMeta = {
  recipientName: string
  senderName: string
  origin: string
  message?: string
}

export type ClaimLink = ClaimMeta & {
  pda: PublicKey
  seed: Uint8Array
  claimKeypair: Keypair
}

export const TRANSFER_SEED = 'transfer'

/** Seed 32 byte acak untuk claim keypair. */
export function newClaimSeed(): Uint8Array {
  const seed = new Uint8Array(32)
  crypto.getRandomValues(seed)
  return seed
}

export function claimKeypairFromSeed(seed: Uint8Array): Keypair {
  if (seed.length !== 32) throw new Error('Seed klaim harus 32 byte')
  return Keypair.fromSeed(seed)
}

/** PDA Transfer = seeds [b"transfer", claim_pubkey]. */
export function transferPda(claimPubkey: PublicKey, programId: PublicKey): PublicKey {
  return PublicKey.findProgramAddressSync(
    [new TextEncoder().encode(TRANSFER_SEED), claimPubkey.toBytes()],
    programId,
  )[0]
}

export function buildClaimLink(
  args: {
    /** Domain situs, mis. window.location.origin ("https://kirpul.vercel.app"). */
    siteOrigin: string
    pda: PublicKey
    seed: Uint8Array
  } & ClaimMeta,
): string {
  const parts = [
    `k=${bs58.encode(args.seed)}`,
    `n=${encodeURIComponent(args.recipientName)}`,
    `s=${encodeURIComponent(args.senderName)}`,
    `o=${encodeURIComponent(args.origin)}`, // asal pengirim, mis. Hong Kong
  ]
  if (args.message) parts.push(`m=${encodeURIComponent(args.message)}`)
  return `${trimSlash(args.siteOrigin)}/c/${args.pda.toBase58()}#${parts.join('&')}`
}

function trimSlash(s: string) {
  return s.endsWith('/') ? s.slice(0, -1) : s
}

export class ClaimLinkError extends Error {}

/** Parse dari pathname + hash, atau dari URL penuh. */
export function parseClaimLink(input: { pathname: string; hash: string } | string): ClaimLink {
  const { pathname, hash } =
    typeof input === 'string' ? new URL(input, 'https://kirpul.local') : input
  const m = pathname.match(/^\/c\/([1-9A-HJ-NP-Za-km-z]{32,44})(?:\/|$)/)
  if (!m) throw new ClaimLinkError('Alamat klaim tidak dikenali')
  let pda: PublicKey
  try {
    pda = new PublicKey(m[1])
  } catch {
    throw new ClaimLinkError('Alamat klaim tidak valid')
  }
  const params = new URLSearchParams(hash.startsWith('#') ? hash.slice(1) : hash)
  const k = params.get('k')
  if (!k) throw new ClaimLinkError('Kunci klaim tidak ada di link')
  let seed: Uint8Array
  try {
    seed = bs58.decode(k)
  } catch {
    throw new ClaimLinkError('Kunci klaim rusak')
  }
  if (seed.length !== 32) throw new ClaimLinkError('Kunci klaim harus 32 byte')
  // URLSearchParams sudah men-decode %XX. Nilai di-encodeURIComponent saat dibuat.
  return {
    pda,
    seed,
    claimKeypair: claimKeypairFromSeed(seed),
    recipientName: params.get('n') ?? '',
    senderName: params.get('s') ?? '',
    origin: params.get('o') ?? '',
    message: params.get('m') ?? undefined,
  }
}

/** Validasi wajib: Keypair.fromSeed(seed).publicKey == transfer.claim_pubkey. */
export function seedMatches(link: ClaimLink, claimPubkey: PublicKey): boolean {
  return link.claimKeypair.publicKey.equals(claimPubkey)
}

/** Tampilan link terpotong dengan k disamarkan, untuk layar "Link klaim siap". */
export function maskClaimLink(link: string): string {
  const [base, frag = ''] = link.split('#')
  const url = base.replace(/^https?:\/\//, '')
  const short = url.replace(/(\/c\/)(.{4}).+(.{4})$/, '$1$2…$3')
  const masked = frag.replace(/k=[^&]+/, 'k=••••••')
  return `${short}#${masked.split('&')[0]}`
}
```

### `src/lib/program.test.ts`

```
import { Connection, Keypair } from '@solana/web3.js'
import { describe, expect, it } from 'vitest'
import { BN } from '@anchor-lang/core'
import bs58 from 'bs58'
import {
  PROGRAM_USDC_MINT,
  PROGRAM_USDT_MINT,
  ataOf,
  claimIx,
  createTransferIx,
  isAllowedMint,
  readonlyProgram,
  refundIx,
  statusOf,
  vaultOf,
} from './program'
import { transferPda } from './link'

// Tidak ada panggilan jaringan: hanya membangun instruksi dan encode/decode akun.
const program = readonlyProgram(new Connection('http://127.0.0.1:8899'))

describe('program IDL hasil anchor build', () => {
  it('create_transfer: discriminator dan akun', async () => {
    const sender = Keypair.generate().publicKey
    const claim = Keypair.generate().publicKey
    const { ix, pda } = await createTransferIx(program, {
      sender,
      claimPubkey: claim,
      amountBase: 64_100_000n,
      expiresAt: 1_800_000_000,
    })
    expect([...ix.data.subarray(0, 8)]).toEqual([142, 232, 86, 212, 85, 158, 131, 190])
    expect(ix.data.readBigUInt64LE(8)).toBe(64_100_000n)
    expect(ix.data.readBigInt64LE(16)).toBe(1_800_000_000n)
    expect(pda.equals(transferPda(claim, program.programId))).toBe(true)
    const keys = ix.keys.map((k) => k.pubkey.toBase58())
    expect(keys[0]).toBe(sender.toBase58())
    expect(keys[1]).toBe(claim.toBase58())
    expect(keys[3]).toBe(ataOf(sender).toBase58())
    expect(keys[4]).toBe(pda.toBase58())
    expect(keys[5]).toBe(vaultOf(pda).toBase58())
    expect(ix.keys[0].isSigner && ix.keys[0].isWritable).toBe(true)
  })

  it('claim dan refund dapat dibangun', async () => {
    const pda = Keypair.generate().publicKey
    const sender = Keypair.generate().publicKey
    const c = await claimIx(program, {
      claimPubkey: Keypair.generate().publicKey,
      payer: Keypair.generate().publicKey,
      recipient: Keypair.generate().publicKey,
      pda,
      sender,
    })
    expect(c.keys).toHaveLength(11)
    expect(c.keys[0].isSigner && c.keys[1].isSigner).toBe(true)
    const r = await refundIx(program, { sender, pda })
    expect(r.keys).toHaveLength(8)
  })

  it('akun Transfer: sender ada di offset 8 (memcmp riwayat)', async () => {
    const sender = Keypair.generate().publicKey
    const data = await program.coder.accounts.encode('transfer', {
      sender,
      claimPubkey: Keypair.generate().publicKey,
      mint: Keypair.generate().publicKey,
      amount: new BN(1_000_000),
      createdAt: new BN(1),
      expiresAt: new BN(2),
      status: { open: {} },
      bump: 255,
    })
    expect(bs58.encode(data.subarray(8, 40))).toBe(sender.toBase58())
    const decoded = program.coder.accounts.decode('transfer', data)
    expect(statusOf(decoded)).toBe('open')
    expect(data.length).toBe(8 + 32 * 3 + 8 * 3 + 1 + 1)
  })

  it('USDT: create memakai mint USDT, mint lain ditolak di klien', async () => {
    expect(program.programId.toBase58()).toBe('GyCPwKaKJKWot8RSYxexAj7ATS5iKNV7XCXqr9ZzcXjN')
    expect(PROGRAM_USDC_MINT.toBase58()).toBe('4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU')
    expect(isAllowedMint(PROGRAM_USDT_MINT)).toBe(true)
    expect(isAllowedMint(Keypair.generate().publicKey)).toBe(false)
    const sender = Keypair.generate().publicKey
    const { ix, pda } = await createTransferIx(program, {
      sender,
      claimPubkey: Keypair.generate().publicKey,
      amountBase: 5_000_000n,
      expiresAt: 1_800_000_000,
      mint: PROGRAM_USDT_MINT,
    })
    expect(ix.keys[2].pubkey.equals(PROGRAM_USDT_MINT)).toBe(true)
    expect(ix.keys[3].pubkey.equals(ataOf(sender, PROGRAM_USDT_MINT))).toBe(true)
    expect(ix.keys[5].pubkey.equals(vaultOf(pda, PROGRAM_USDT_MINT))).toBe(true)
    await expect(
      createTransferIx(program, {
        sender,
        claimPubkey: Keypair.generate().publicKey,
        amountBase: 1n,
        expiresAt: 1_800_000_000,
        mint: Keypair.generate().publicKey,
      }),
    ).rejects.toThrow('tidak diizinkan')
  })
})
```

### `src/lib/program.ts`

Klien program kirpul\_escrow.

```
/**
 * Klien program kirpul_escrow.
 *
 * src/idl/* adalah hasil `anchor build` (Anchor 1.2.2) untuk program
 * GyCPwKaKJKWot8RSYxexAj7ATS5iKNV7XCXqr9ZzcXjN. Setelah mengubah program, salin ulang:
 *   bun run idl:copy
 * Program hanya menerima mint USDC_MINT dan USDT_MINT (konstanta di IDL); mint lain ditolak
 * MintNotAllowed (6008).
 * Kode di bawah memakai accountsPartial, jadi akun program (token, ATA, system) yang
 * punya address tetap di IDL ikut ter-resolve otomatis.
 */
import { AnchorProvider, BN, Program, type IdlAccounts } from '@anchor-lang/core'
import type { AnchorWallet } from '@solana/wallet-adapter-react'
import { getAssociatedTokenAddressSync } from '@solana/spl-token'
import { type Connection, PublicKey, type TransactionInstruction } from '@solana/web3.js'
import idlJson from '../idl/kirpul_escrow.json'
import type { KirpulEscrow } from '../idl/kirpul_escrow'
import { env } from './env'
import { transferPda } from './link'

export type TransferAccount = IdlAccounts<KirpulEscrow>['transfer']
export type TransferStatus = 'open' | 'claimed' | 'refunded'

const idl = { ...(idlJson as KirpulEscrow), address: env.programId.toBase58() } as KirpulEscrow

function idlConstant(name: string): string {
  const c = (idlJson as { constants?: { name: string; value: string }[] }).constants?.find(
    (x) => x.name === name,
  )
  if (!c) throw new Error(`Konstanta ${name} tidak ada di IDL`)
  return c.value
}

/** Mint yang diizinkan program (dari IDL, versi devnet). */
export const PROGRAM_USDC_MINT = new PublicKey(idlConstant('USDC_MINT'))
export const PROGRAM_USDT_MINT = new PublicKey(idlConstant('USDT_MINT'))
export type Asset = 'usdc' | 'usdt'
export const mintOfAsset = (asset: Asset): PublicKey =>
  asset === 'usdt' ? PROGRAM_USDT_MINT : PROGRAM_USDC_MINT
export const isAllowedMint = (mint: PublicKey): boolean =>
  mint.equals(PROGRAM_USDC_MINT) || mint.equals(PROGRAM_USDT_MINT)
export const assetOfMint = (mint: PublicKey): Asset | null =>
  mint.equals(PROGRAM_USDT_MINT) ? 'usdt' : mint.equals(PROGRAM_USDC_MINT) ? 'usdc' : null

/** Program baca saja (tanpa wallet). Cukup untuk fetch dan membangun instruksi. */
export function readonlyProgram(connection: Connection): Program<KirpulEscrow> {
  return new Program<KirpulEscrow>(idl, { connection })
}

/** Program dengan wallet (pengirim) untuk create_transfer dan refund. */
export function walletProgram(connection: Connection, wallet: AnchorWallet): Program<KirpulEscrow> {
  const provider = new AnchorProvider(connection, wallet, { commitment: 'confirmed' })
  return new Program<KirpulEscrow>(idl, provider)
}

export function statusOf(account: Pick<TransferAccount, 'status'>): TransferStatus {
  const s = account.status as Record<string, unknown>
  if ('claimed' in s) return 'claimed'
  if ('refunded' in s) return 'refunded'
  return 'open'
}

/** Status tampilan, termasuk kedaluwarsa yang belum ditarik. */
export type DisplayStatus = 'waiting' | 'claimed' | 'expired' | 'refunded'
export function displayStatusOf(account: TransferAccount, nowSec = Date.now() / 1000): DisplayStatus {
  const s = statusOf(account)
  if (s === 'claimed') return 'claimed'
  if (s === 'refunded') return 'refunded'
  return nowSec >= account.expiresAt.toNumber() ? 'expired' : 'waiting'
}

/** Vault = ATA(mint, owner = transfer PDA), allowOwnerOffCurve. */
export const vaultOf = (pda: PublicKey, mint = env.usdcMint) =>
  getAssociatedTokenAddressSync(mint, pda, true)

export const ataOf = (owner: PublicKey, mint = env.usdcMint) =>
  getAssociatedTokenAddressSync(mint, owner, true)

export async function createTransferIx(
  program: Program<KirpulEscrow>,
  args: {
    sender: PublicKey
    claimPubkey: PublicKey
    amountBase: bigint
    expiresAt: number
    /** USDC (default) atau USDT. Harus salah satu mint yang diizinkan program. */
    mint?: PublicKey
  },
): Promise<{ ix: TransactionInstruction; pda: PublicKey }> {
  const mint = args.mint ?? env.usdcMint
  if (!isAllowedMint(mint)) throw new Error(`Mint ${mint.toBase58()} tidak diizinkan program`)
  const pda = transferPda(args.claimPubkey, program.programId)
  const ix = await program.methods
    .createTransfer(new BN(args.amountBase.toString()), new BN(args.expiresAt))
    .accountsPartial({
      sender: args.sender,
      claim: args.claimPubkey,
      mint,
      senderToken: ataOf(args.sender, mint),
      transfer: pda,
      vault: vaultOf(pda, mint),
    })
    .instruction()
  return { ix, pda }
}

export async function claimIx(
  program: Program<KirpulEscrow>,
  args: {
    claimPubkey: PublicKey
    payer: PublicKey // relayer
    recipient: PublicKey // wallet penerima atau alamat deposit exchange
    pda: PublicKey
    sender: PublicKey // transfer.sender, menerima rent vault
    /** transfer.mint. Wajib diisi untuk transfer USDT. */
    mint?: PublicKey
  },
): Promise<TransactionInstruction> {
  const mint = args.mint ?? env.usdcMint
  return program.methods
    .claim()
    .accountsPartial({
      claim: args.claimPubkey,
      payer: args.payer,
      recipient: args.recipient,
      transfer: args.pda,
      sender: args.sender,
      mint,
      vault: vaultOf(args.pda, mint),
      recipientToken: ataOf(args.recipient, mint),
    })
    .instruction()
}

export async function refundIx(
  program: Program<KirpulEscrow>,
  args: { sender: PublicKey; pda: PublicKey; mint?: PublicKey },
): Promise<TransactionInstruction> {
  const mint = args.mint ?? env.usdcMint
  return program.methods
    .refund()
    .accountsPartial({
      sender: args.sender,
      transfer: args.pda,
      mint,
      vault: vaultOf(args.pda, mint),
      senderToken: ataOf(args.sender, mint),
    })
    .instruction()
}
```

### `src/lib/queryKeys.ts`

Query keys sesuai kontrak. Selalu pakai string base58 untuk pubkey agar key stabil.

```
/**
 * Query keys sesuai kontrak. Selalu pakai string base58 untuk pubkey agar key stabil.
 * staleTime per key ada di `queryOptionsDefaults` di bawah.
 */
export type Currency = 'HKD' | 'TWD' | 'MYR' | 'SGD' | 'KRW' | 'SAR' | 'USD'
export type CashoutAsset = 'usdc' | 'usdt'

export const queryKeys = {
  prices: (currency: Currency) => ['prices', currency] as const,
  chart: () => ['chart', 'idr', 30] as const,
  cashout: (asset: CashoutAsset) => ['cashout', asset] as const,
  balance: (owner: string, mint: string) => ['balance', owner, mint] as const,
  transfers: (sender: string) => ['transfers', sender] as const,
  transfer: (pda: string) => ['transfer', pda] as const,
  portfolio: (owner: string) => ['portfolio', owner] as const,
}

export const STALE = {
  prices: 60_000,
  chart: 3_600_000,
  cashout: 300_000,
  balance: 0,
  transfers: 30_000,
  transfer: 10_000,
  portfolio: 30_000,
} as const
```

### `src/lib/tokens.ts`

```
import type { PublicKey } from '@solana/web3.js'
import { env } from './env'

/** Token yang bisa dikirim. Keduanya 6 desimal, sesuai batas program (mint.decimals == 6). */
export type TokenSymbol = 'USDC' | 'USDT'

export type TokenInfo = {
  symbol: TokenSymbol
  name: string
  decimals: 6
  /** null = belum tersedia di cluster ini. */
  mint: PublicKey | null
  /** id CoinGecko untuk harga. */
  coingeckoId: 'usd-coin' | 'tether'
  cashoutAsset: 'usdc' | 'usdt'
}

export const TOKENS: Record<TokenSymbol, TokenInfo> = {
  USDC: { symbol: 'USDC', name: 'USD Coin', decimals: 6, mint: env.usdcMint, coingeckoId: 'usd-coin', cashoutAsset: 'usdc' },
  USDT: { symbol: 'USDT', name: 'Tether USD', decimals: 6, mint: env.usdtMint, coingeckoId: 'tether', cashoutAsset: 'usdt' },
}

export const TOKEN_LIST: TokenInfo[] = [TOKENS.USDC, TOKENS.USDT]

export const isTokenAvailable = (s: TokenSymbol) => TOKENS[s].mint !== null

/** Cari simbol dari mint (untuk riwayat dan halaman klaim). Default USDC. */
export function symbolOfMint(mint: PublicKey | string | null | undefined): TokenSymbol {
  if (!mint) return 'USDC'
  const m = typeof mint === 'string' ? mint : mint.toBase58()
  if (env.usdtMint && env.usdtMint.toBase58() === m) return 'USDT'
  return 'USDC'
}
```

### `src/lib/txStage.test.ts`

```
import { describe, expect, it } from 'vitest'
import { classifyTxError } from './txStage'

describe('classifyTxError', () => {
  it('detects wallet rejection', () => {
    expect(classifyTxError({ name: 'WalletSignTransactionError', message: 'User rejected the request.' })).toBe('rejected')
    expect(classifyTxError({ code: 4001, message: 'x' })).toBe('rejected')
  })
  it('detects expiry', () => {
    expect(classifyTxError({ name: 'TransactionExpiredBlockheightExceededError', message: 'x' })).toBe('expired')
    expect(classifyTxError(new Error('Signature abc has expired: block height exceeded.'))).toBe('expired')
  })
  it('falls back to failed', () => {
    expect(classifyTxError(new Error('TX_FAILED: {"InstructionError":[0,{"Custom":6001}]}'))).toBe('failed')
  })
})
```

### `src/lib/txStage.ts`

Tahap transaksi untuk UI loading bertahap (TxProgress):

```
/**
 * Tahap transaksi untuk UI loading bertahap (TxProgress):
 * idle -> signing (wallet) -> sending -> confirming (ada signature, link explorer) -> success
 * Akhir gagal: rejected (pengguna menolak di wallet), expired (blockhash habis), failed (lainnya).
 */
export type TxStage = 'idle' | 'signing' | 'sending' | 'confirming' | 'success' | 'rejected' | 'expired' | 'failed'

export type TxState = {
  stage: TxStage
  signature: string | null
  error: string | null
}

export const TX_IDLE: TxState = { stage: 'idle', signature: null, error: null }

export const isTxBusy = (s: TxStage) => s === 'signing' || s === 'sending' || s === 'confirming'
export const isTxEnd = (s: TxStage) => s === 'success' || s === 'rejected' || s === 'expired' || s === 'failed'

/** Kelompokkan error dari wallet-adapter, web3.js, dan relay ke tahap akhir. */
export function classifyTxError(err: unknown): Exclude<TxStage, 'idle' | 'signing' | 'sending' | 'confirming' | 'success'> {
  const e = err as { name?: string; message?: string; code?: number; error?: { code?: number } } | null
  const name = e?.name ?? ''
  const msg = (e?.message ?? String(err ?? '')).toLowerCase()
  const code = e?.code ?? e?.error?.code
  if (
    code === 4001 ||
    msg.includes('user rejected') ||
    msg.includes('rejected the request') ||
    msg.includes('user denied') ||
    msg.includes('declined') ||
    msg.includes('cancel') ||
    name === 'WalletWindowClosedError'
  ) {
    return 'rejected'
  }
  if (
    name === 'TransactionExpiredBlockheightExceededError' ||
    name === 'TransactionExpiredTimeoutError' ||
    msg.includes('block height exceeded') ||
    msg.includes('blockhash not found') ||
    msg.includes('expired') ||
    msg.includes('was not confirmed in')
  ) {
    return 'expired'
  }
  return 'failed'
}

/** Pesan error singkat yang aman ditampilkan. */
export function txErrorText(err: unknown): string {
  const m = (err as { message?: string } | null)?.message ?? String(err ?? '')
  return m.length > 160 ? `${m.slice(0, 157)}…` : m
}
```

### `src/lib/useTxMutation.ts`

```
import { queryKeys } from './queryKeys'
import { useConnection, useWallet } from '@solana/wallet-adapter-react'
import { type QueryKey, useMutation, useQueryClient } from '@tanstack/react-query'
import {
  ComputeBudgetProgram,
  type Connection,
  type PublicKey,
  type Signer,
  Transaction,
  type TransactionInstruction,
} from '@solana/web3.js'
import { useCallback, useState } from 'react'
import { classifyTxError, TX_IDLE, type TxState, txErrorText } from './txStage'

export type BuiltTx<TResult> = {
  instructions: TransactionInstruction[]
  /** Signer tambahan selain wallet (jarang dipakai). */
  signers?: Signer[]
  result: TResult
}

type Options<TVars, TResult> = {
  /** Bangun instruksi. Wallet pengirim = feePayer dan penanda tangan. */
  build: (vars: TVars, ctx: { publicKey: PublicKey; connection: Connection }) => Promise<BuiltTx<TResult>>
  /** Query yang di-invalidate setelah konfirmasi 'confirmed'. */
  invalidate: (vars: TVars, out: TResult & { signature: string }, publicKey: PublicKey) => QueryKey[]
  computeUnitPrice?: number // micro-lamports, opsional
  /** Efek samping setelah konfirmasi, mis. simpan ke store lokal. */
  onConfirmed?: (out: TResult & { signature: string }, vars: TVars) => void
}

/**
 * Helper kontrak: bangun tx, minta tanda tangan wallet, kirim, confirmTransaction(sent,'confirmed'),
 * lalu Promise.all(invalidateQueries). `tx` memberi tahap untuk TxProgress:
 * signing -> sending -> confirming (ada signature) -> success | rejected | expired | failed.
 */
export function useTxMutation<TVars, TResult>(opts: Options<TVars, TResult>) {
  const { connection } = useConnection()
  const { publicKey, sendTransaction, signTransaction } = useWallet()
  const qc = useQueryClient()
  const [tx, setTx] = useState<TxState>(TX_IDLE)

  const mutation = useMutation({
    mutationFn: async (vars: TVars) => {
      if (!publicKey) throw new Error('WALLET_NOT_CONNECTED')
      setTx({ stage: 'signing', signature: null, error: null })
      const built = await opts.build(vars, { publicKey, connection })
      const { blockhash, lastValidBlockHeight } = await connection.getLatestBlockhash('confirmed')
      const t = new Transaction({ feePayer: publicKey, blockhash, lastValidBlockHeight })
      if (opts.computeUnitPrice) {
        t.add(ComputeBudgetProgram.setComputeUnitPrice({ microLamports: opts.computeUnitPrice }))
      }
      t.add(...built.instructions)

      let signature: string
      if (signTransaction) {
        // Pisahkan tanda tangan dan pengiriman supaya UI bisa menampilkan dua tahap.
        if (built.signers?.length) t.partialSign(...built.signers)
        const signed = await signTransaction(t)
        setTx({ stage: 'sending', signature: null, error: null })
        signature = await connection.sendRawTransaction(signed.serialize(), {
          preflightCommitment: 'confirmed',
        })
      } else {
        signature = await sendTransaction(t, connection, {
          signers: built.signers,
          preflightCommitment: 'confirmed',
        })
      }
      setTx({ stage: 'confirming', signature, error: null })
      const conf = await connection.confirmTransaction({ signature, blockhash, lastValidBlockHeight }, 'confirmed')
      if (conf.value.err) {
        const err = new Error(`TX_FAILED: ${JSON.stringify(conf.value.err)}`)
        ;(err as Error & { signature?: string }).signature = signature
        throw err
      }
      return { ...built.result, signature }
    },
    onSuccess: async (out, vars) => {
      opts.onConfirmed?.(out, vars)
      if (publicKey) {
        await Promise.all(
          // Nilai rupiah saldo (/api/portfolio) selalu ikut disegarkan setelah transaksi.
          [...opts.invalidate(vars, out, publicKey), queryKeys.portfolio(publicKey.toBase58())].map((queryKey) =>
            qc.invalidateQueries({ queryKey }),
          ),
        )
      }
      setTx({ stage: 'success', signature: out.signature, error: null })
    },
    onError: (err) => {
      setTx((prev) => ({
        stage: classifyTxError(err),
        signature: (err as { signature?: string }).signature ?? prev.signature,
        error: txErrorText(err),
      }))
    },
  })

  const resetTx = useCallback(() => {
    setTx(TX_IDLE)
    mutation.reset()
  }, [mutation])

  return Object.assign(mutation, { tx, resetTx })
}
```

## Store

Store zustand yang disimpan di perangkat. Link klaim (berisi seed) hanya ada di store `sent` milik pengirim, tidak pernah dikirim ke server.

### `src/stores/claim.ts`

```
import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import type { CashoutRow } from '../lib/api'

/**
 * Pilihan penerima antar layar klaim (exchange, hasil klaim).
 * Disimpan di sessionStorage supaya layar sukses tetap utuh setelah reload.
 * Terikat ke satu pda: buka link lain berarti mulai dari awal.
 */
export type ClaimResult = {
  signature: string
  recipient: string
  amount: number
  symbol: string
  /** null bila diklaim ke wallet sendiri. */
  exchange: Pick<CashoutRow, 'exchangeId' | 'exchangeName' | 'tradeUrl' | 'last'> | null
}

type ClaimState = {
  pda: string | null
  /** Fragment link (#k=...) untuk kembali dari /connect tanpa menaruh kunci di query string. */
  hash: string | null
  exchange: CashoutRow | null
  result: ClaimResult | null
  chooseExchange: (pda: string, row: CashoutRow) => void
  clearExchange: (pda: string) => void
  setResult: (pda: string, result: ClaimResult) => void
  rememberLink: (pda: string, hash: string) => void
}

export const useClaimStore = create<ClaimState>()(
  persist(
    (set) => ({
      pda: null,
      hash: null,
      exchange: null,
      result: null,
      chooseExchange: (pda, row) =>
        set((s) => (s.pda === pda ? { exchange: row } : { pda, hash: null, exchange: row, result: null })),
      clearExchange: (pda) =>
        set((s) => (s.pda === pda ? { exchange: null } : { pda, hash: null, exchange: null, result: null })),
      setResult: (pda, result) =>
        set((s) => (s.pda === pda ? { result } : { pda, hash: null, result, exchange: null })),
      rememberLink: (pda, hash) =>
        set((s) => (s.pda === pda ? (s.hash === hash ? s : { hash }) : { pda, hash, exchange: null, result: null })),
    }),
    {
      name: 'kirpul-claim',
      version: 1,
      storage: createJSONStorage(() => sessionStorage),
      partialize: (s) => ({ pda: s.pda, hash: s.hash, exchange: s.exchange, result: s.result }),
    },
  ),
)

/** Exchange pilihan untuk pda ini, atau null. */
export const useChosenExchange = (pda: string | undefined) =>
  useClaimStore((s) => (pda && s.pda === pda ? s.exchange : null))

/** Hasil klaim untuk pda ini, atau null. */
export const useClaimResult = (pda: string | undefined) =>
  useClaimStore((s) => (pda && s.pda === pda ? s.result : null))
```

### `src/stores/draft.ts`

```
import { create } from 'zustand'
import type { Lang } from '../lib/i18n'
import type { Currency } from '../lib/queryKeys'
import type { TokenSymbol } from '../lib/tokens'

/** Draft alur Send (token, cara kirim, penerima, nominal). Tidak di-persist. */
export type SendMode = 'link' | 'address'
export type ExpiryDays = 1 | 3 | 7 | 30
export const EXPIRY_OPTIONS: ExpiryDays[] = [1, 3, 7, 30]

/** Nama asal pengirim per mata uang, dipakai sebagai teks "o" di link klaim. */
export const ORIGIN_BY_CURRENCY: Record<Currency, Record<Lang, string>> = {
  HKD: { en: 'Hong Kong', id: 'Hong Kong' },
  TWD: { en: 'Taiwan', id: 'Taiwan' },
  MYR: { en: 'Malaysia', id: 'Malaysia' },
  SGD: { en: 'Singapore', id: 'Singapura' },
  KRW: { en: 'South Korea', id: 'Korea Selatan' },
  SAR: { en: 'Saudi Arabia', id: 'Arab Saudi' },
  USD: { en: 'United States', id: 'Amerika Serikat' },
}

export const CURRENCIES: Currency[] = ['HKD', 'TWD', 'MYR', 'SGD', 'KRW', 'SAR', 'USD']

export const originName = (currency: Currency, lang: Lang) => ORIGIN_BY_CURRENCY[currency][lang]

type DraftFields = {
  token: TokenSymbol
  mode: SendMode
  /** Mode link: nominal dalam mata uang lokal. */
  currency: Currency
  localInput: string
  /** Mode alamat: nominal token langsung. */
  tokenInput: string
  recipientName: string
  senderName: string
  message: string
  expiresInDays: ExpiryDays
  /** Mode alamat: alamat Solana tujuan (base58) dan label opsional. */
  address: string
  addressLabel: string
}

type DraftState = DraftFields & {
  set: (patch: Partial<DraftFields>) => void
  reset: () => void
}

const initial: DraftFields = {
  token: 'USDC',
  mode: 'link',
  currency: 'HKD',
  localInput: '',
  tokenInput: '',
  recipientName: '',
  senderName: '',
  message: '',
  expiresInDays: 7,
  address: '',
  addressLabel: '',
}

export const useDraft = create<DraftState>()((set) => ({
  ...initial,
  set: (patch) => set(patch),
  reset: () => set(initial),
}))
```

### `src/stores/onboarding.test.ts`

```
import { describe, expect, it } from 'vitest'
import { cleanDisplayName, MAX_NAME } from './onboarding'

describe('cleanDisplayName', () => {
  it('membuang spasi di tepi dan spasi ganda', () => {
    expect(cleanDisplayName('  Sari   Dewi ')).toBe('Sari Dewi')
  })
  it('memotong nama yang terlalu panjang', () => {
    expect(cleanDisplayName('a'.repeat(40))).toHaveLength(MAX_NAME)
  })
  it('nama kosong tetap kosong', () => {
    expect(cleanDisplayName('   ')).toBe('')
  })
})
```

### `src/stores/onboarding.ts`

```
import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'

/**
 * Status perangkat: sudah melihat Welcome, saldo disembunyikan, dan nama tampilan.
 * Disimpan di localStorage, tidak pernah dikirim ke server.
 */
type OnboardingState = {
  /** true setelah pengguna memakai salah satu tombol di Welcome atau berhasil connect. */
  seen: boolean
  hideBalance: boolean
  /** Nama tampilan pilihan pengguna. Kosong = pakai alamat wallet singkat. */
  displayName: string
  markSeen: () => void
  toggleHideBalance: () => void
  setDisplayName: (name: string) => void
}

/** Batas panjang nama tampilan, cukup untuk sapaan di header. */
export const MAX_NAME = 24

/** Rapikan nama: buang spasi berlebih dan potong ke MAX_NAME. */
export function cleanDisplayName(name: string): string {
  return name.replace(/\s+/g, ' ').trim().slice(0, MAX_NAME)
}

export const useOnboarding = create<OnboardingState>()(
  persist(
    (set) => ({
      seen: false,
      hideBalance: false,
      displayName: '',
      markSeen: () => set({ seen: true }),
      toggleHideBalance: () => set((s) => ({ hideBalance: !s.hideBalance })),
      setDisplayName: (name) => set({ displayName: cleanDisplayName(name) }),
    }),
    {
      name: 'kirpul-onboarded',
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({ seen: s.seen, hideBalance: s.hideBalance, displayName: s.displayName }),
    },
  ),
)
```

### `src/stores/sent.ts`

```
import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'

/** Data lokal pengirim per PDA (kontrak). Link memuat seed klaim, jadi hanya di perangkat pengirim. */
export type SentEntry = {
  link: string
  currency: string
  localAmount: number
  idrEstimate: number
  recipientName: string
  createdAt: number // ms
  /** Default USDC untuk entri lama. */
  token?: 'USDC' | 'USDT'
  /** link = escrow dengan link klaim (key = PDA). direct = kirim langsung ke alamat (key = signature). */
  kind?: 'link' | 'direct'
  toAddress?: string
  signature?: string
  amountUi?: number
  /** Unix detik, batas klaim (mode link). */
  expiresAt?: number
  /** Nama pengirim terakhir, untuk mengisi otomatis kiriman berikutnya. */
  senderName?: string
}

type SentState = {
  byPda: Record<string, SentEntry>
  add: (pda: string, entry: SentEntry) => void
  remove: (pda: string) => void
  clear: () => void
}

export const useSentStore = create<SentState>()(
  persist(
    (set) => ({
      byPda: {},
      add: (pda, entry) => set((s) => ({ byPda: { ...s.byPda, [pda]: entry } })),
      remove: (pda) =>
        set((s) => {
          const next = { ...s.byPda }
          delete next[pda]
          return { byPda: next }
        }),
      clear: () => set({ byPda: {} }),
    }),
    {
      name: 'kirpul-sent',
      version: 1,
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({ byPda: s.byPda }),
    },
  ),
)

export const useSentEntry = (pda: string | undefined) =>
  useSentStore((s) => (pda ? s.byPda[pda] : undefined))
```

## Hooks

Query dan mutasi TanStack Query. Setiap mutasi meng-invalidate query yang terdampak setelah konfirmasi.

### `src/hooks/useActivity.ts`

```
import { useWallet } from '@solana/wallet-adapter-react'
import { useMemo } from 'react'
import { fromBase } from '../lib/format'
import { displayStatusOf, type DisplayStatus } from '../lib/program'
import { symbolOfMint, type TokenSymbol } from '../lib/tokens'
import { type SentEntry, useSentStore } from '../stores/sent'
import { usePrices } from './usePrices'
import { useTransfers } from './useTransfers'

export type ActivityStatus = DisplayStatus | 'sent'

export type ActivityItem = {
  /** PDA untuk kiriman link, signature untuk kirim langsung. */
  id: string
  kind: 'link' | 'direct'
  status: ActivityStatus
  token: TokenSymbol
  /** Mint token (base58), dipakai untuk refund. */
  mint: string | null
  amountUi: number
  /** Perkiraan rupiah: dari saat kirim kalau ada, kalau tidak dari kurs sekarang. */
  idr: number
  recipientName: string
  /** Detik unix. */
  createdAt: number
  expiresAt: number | null
  link?: string
  toAddress?: string
  signature?: string
}

/**
 * Gabungan kiriman escrow on-chain (milik wallet ini) dan kirim langsung yang dicatat di perangkat.
 * Urut terbaru dulu. Dipakai Home dan Activity.
 */
export function useActivity() {
  const { publicKey } = useWallet()
  const transfers = useTransfers(publicKey)
  const byPda = useSentStore((s) => s.byPda)
  const prices = usePrices('USD')
  const rate = prices.data?.usdcInIdr ?? 0
  const usdtRate = prices.data?.usdtInIdr ?? rate

  const items = useMemo<ActivityItem[]>(() => {
    const rateOf = (t: TokenSymbol) => (t === 'USDT' ? usdtRate : rate)
    const onChain: ActivityItem[] = (transfers.data ?? []).map(({ pda, account }) => {
      const local: SentEntry | undefined = byPda[pda]
      const token = symbolOfMint(account.mint)
      const amountUi = fromBase(account.amount.toString())
      return {
        id: pda,
        kind: 'link',
        status: displayStatusOf(account),
        token,
        mint: account.mint.toBase58(),
        amountUi,
        idr: local?.idrEstimate || amountUi * rateOf(token),
        recipientName: local?.recipientName || '',
        createdAt: account.createdAt.toNumber(),
        expiresAt: account.expiresAt.toNumber(),
        link: local?.link,
      }
    })
    const direct: ActivityItem[] = Object.entries(byPda)
      .filter(([, e]) => e.kind === 'direct')
      .map(([id, e]) => ({
        id,
        kind: 'direct',
        status: 'sent',
        token: e.token ?? 'USDC',
        mint: null,
        amountUi: e.amountUi ?? 0,
        idr: e.idrEstimate || (e.amountUi ?? 0) * rateOf(e.token ?? 'USDC'),
        recipientName: e.recipientName,
        createdAt: Math.floor(e.createdAt / 1000),
        expiresAt: null,
        toAddress: e.toAddress,
        signature: e.signature,
      }))
    return [...onChain, ...direct].sort((a, b) => b.createdAt - a.createdAt)
  }, [transfers.data, byPda, rate, usdtRate])

  return {
    items,
    waiting: items.filter((i) => i.status === 'waiting'),
    expired: items.filter((i) => i.status === 'expired'),
    isLoading: !!publicKey && transfers.isLoading,
    isError: transfers.isError,
    refetch: transfers.refetch,
    connected: !!publicKey,
  }
}
```

### `src/hooks/useAnalytics.test.ts`

```
import { describe, expect, it } from 'vitest'
import {
  type AnalyticsItem,
  averageRate,
  bankFeeSaved,
  byRecipient,
  changePct,
  monthlyBuckets,
  periodBounds,
  summarize,
} from './useAnalytics'

const at = (y: number, m: number, d: number) => Math.floor(new Date(y, m, d, 12).getTime() / 1000)
const item = (over: Partial<AnalyticsItem>): AnalyticsItem => ({
  status: 'claimed',
  amountUi: 10,
  idr: 160_000,
  recipientName: 'Mom',
  createdAt: at(2026, 11, 5),
  ...over,
})
const NOW = new Date(2026, 11, 14, 10)

describe('periodBounds', () => {
  it('month covers the calendar month and the one before', () => {
    const b = periodBounds('month', NOW)
    expect(new Date(b.start * 1000)).toEqual(new Date(2026, 11, 1))
    expect(new Date(b.end * 1000)).toEqual(new Date(2027, 0, 1))
    expect(new Date(b.prevStart * 1000)).toEqual(new Date(2026, 10, 1))
    expect(b.prevEnd).toBe(b.start)
  })
  it('year covers the calendar year', () => {
    const b = periodBounds('year', NOW)
    expect(new Date(b.start * 1000)).toEqual(new Date(2026, 0, 1))
    expect(new Date(b.prevStart * 1000)).toEqual(new Date(2025, 0, 1))
  })
  it('january looks back to december', () => {
    const b = periodBounds('month', new Date(2027, 0, 3))
    expect(new Date(b.prevStart * 1000)).toEqual(new Date(2026, 11, 1))
  })
})

describe('small helpers', () => {
  it('changePct', () => {
    expect(changePct(155, 100)).toBeCloseTo(55)
    expect(changePct(50, 100)).toBeCloseTo(-50)
    expect(changePct(10, 0)).toBeNull()
  })
  it('averageRate is amount weighted with fallback', () => {
    expect(averageRate([{ amountUi: 10, idr: 160_000 }, { amountUi: 30, idr: 492_000 }], 1)).toBeCloseTo(16_300)
    expect(averageRate([], 16_200)).toBe(16_200)
  })
  it('bankFeeSaved uses 6.5 percent', () => {
    expect(bankFeeSaved(1_000_000)).toBeCloseTo(65_000)
    expect(bankFeeSaved(-5)).toBe(0)
  })
})

describe('byRecipient', () => {
  it('groups names case insensitively and sorts by rupiah', () => {
    const rows = byRecipient([
      item({ recipientName: 'Mom', idr: 600 }),
      item({ recipientName: 'mom ', idr: 200 }),
      item({ recipientName: 'Dad', idr: 200 }),
    ])
    expect(rows.map((r) => r.name)).toEqual(['Mom', 'Dad'])
    expect(rows[0].share).toBeCloseTo(0.8)
    expect(rows[0].count).toBe(2)
  })
  it('uses the address when there is no name, and folds the tail into others', () => {
    const rows = byRecipient(
      [
        item({ recipientName: '', toAddress: 'AAA', idr: 50 }),
        item({ recipientName: 'B', idr: 40 }),
        item({ recipientName: 'C', idr: 30 }),
        item({ recipientName: 'D', idr: 20 }),
      ],
      2,
    )
    expect(rows[0]).toMatchObject({ name: '', address: 'AAA' })
    expect(rows).toHaveLength(3)
    expect(rows[2]).toMatchObject({ others: true, idr: 50, count: 2 })
    expect(rows.reduce((s, r) => s + r.share, 0)).toBeCloseTo(1)
  })
})

describe('monthlyBuckets', () => {
  it('returns the last n months with the current one last', () => {
    const b = monthlyBuckets([item({ amountUi: 5 }), item({ amountUi: 7, createdAt: at(2026, 9, 2) })], 6, NOW)
    expect(b).toHaveLength(6)
    expect(new Date(b[0].start * 1000)).toEqual(new Date(2026, 6, 1))
    expect(b[5]).toMatchObject({ usd: 5, current: true })
    expect(b[3].usd).toBe(7)
  })
})

describe('summarize', () => {
  const items: AnalyticsItem[] = [
    item({ amountUi: 100, idr: 1_620_000, status: 'claimed' }),
    item({ amountUi: 55, idr: 891_000, status: 'waiting', recipientName: 'Dad', createdAt: at(2026, 11, 12) }),
    item({ amountUi: 40, idr: 640_000, status: 'refunded', createdAt: at(2026, 11, 13) }),
    item({ amountUi: 100, idr: 1_600_000, createdAt: at(2026, 10, 20) }),
  ]
  it('totals the month without refunds and compares with last month', () => {
    const s = summarize(items, 'month', NOW, 16_000)
    expect(s.totalUsd).toBe(155)
    expect(s.totalIdr).toBe(2_511_000)
    expect(s.count).toBe(2)
    expect(s.claimed).toBe(1)
    expect(s.waiting).toBe(1)
    expect(s.changePct).toBeCloseTo(55)
    expect(s.avgRate).toBeCloseTo(2_511_000 / 155)
    expect(s.avgRateIsFallback).toBe(false)
    expect(s.savedIdr).toBeCloseTo(2_511_000 * 0.065)
    expect(s.recipients.map((r) => r.name)).toEqual(['Mom', 'Dad'])
    expect(s.buckets).toHaveLength(6)
    expect(s.hasHistory).toBe(true)
  })
  it('year view has 12 buckets and no previous year', () => {
    const s = summarize(items, 'year', NOW, 16_000)
    expect(s.totalUsd).toBe(255)
    expect(s.changePct).toBeNull()
    expect(s.buckets).toHaveLength(12)
  })
  it('empty history falls back to the current rate', () => {
    const s = summarize([], 'month', NOW, 16_200)
    expect(s.hasHistory).toBe(false)
    expect(s.avgRate).toBe(16_200)
    expect(s.avgRateIsFallback).toBe(true)
    expect(s.recipients).toEqual([])
  })
})

describe('withRateAtSend', () => {
  it('uses backend rate at send for link items only', async () => {
    const { withRateAtSend } = await import('./useAnalytics')
    const items = [
      { id: 'pda1', kind: 'link' as const, amountUi: 10, idr: 1 },
      { id: 'sig1', kind: 'direct' as const, amountUi: 5, idr: 2 },
      { id: 'pda2', kind: 'link' as const, amountUi: 3, idr: 3 },
    ]
    const out = withRateAtSend(items, [
      { pda: 'pda1', amount: 10, rateIdrAtSend: 16_000 },
      { pda: 'pda2', amount: 3, rateIdrAtSend: null },
    ])
    expect(out.map((i) => i.idr)).toEqual([160_000, 2, 3])
  })
})
```

### `src/hooks/useAnalytics.ts`

```
import { useWallet } from '@solana/wallet-adapter-react'
import { useQuery } from '@tanstack/react-query'
import { useMemo, useState } from 'react'
import { getJson } from '../lib/api'
import { type ActivityItem, useActivity } from './useActivity'
import { usePrices } from './usePrices'

/**
 * Statistik pribadi dari riwayat kiriman (useActivity). Semua hitungan di fungsi murni
 * supaya mudah dites; hook di bawah hanya merangkai data.
 */

export type Period = 'month' | 'year'

/** Asumsi biaya transfer bank luar negeri biasa: 6.5% dari nominal. Hanya perkiraan. */
export const BANK_FEE_RATE = 0.065

/** Penerima teratas yang ditampilkan, sisanya digabung jadi "lainnya". */
export const TOP_RECIPIENTS = 4

export type AnalyticsItem = Pick<
  ActivityItem,
  'status' | 'amountUi' | 'idr' | 'recipientName' | 'toAddress' | 'createdAt'
>

/** Kiriman yang ditarik kembali tidak dihitung sebagai uang terkirim. */
export const countsAsSent = (i: Pick<AnalyticsItem, 'status'>) => i.status !== 'refunded'

const sec = (d: Date) => Math.floor(d.getTime() / 1000)

/** Batas periode berjalan dan periode sebelumnya (detik unix, akhir eksklusif), waktu lokal. */
export function periodBounds(period: Period, now: Date) {
  const y = now.getFullYear()
  const m = now.getMonth()
  if (period === 'month') {
    return {
      start: sec(new Date(y, m, 1)),
      end: sec(new Date(y, m + 1, 1)),
      prevStart: sec(new Date(y, m - 1, 1)),
      prevEnd: sec(new Date(y, m, 1)),
    }
  }
  return {
    start: sec(new Date(y, 0, 1)),
    end: sec(new Date(y + 1, 0, 1)),
    prevStart: sec(new Date(y - 1, 0, 1)),
    prevEnd: sec(new Date(y, 0, 1)),
  }
}

export function inRange<T extends Pick<AnalyticsItem, 'createdAt'>>(items: T[], start: number, end: number): T[] {
  return items.filter((i) => i.createdAt >= start && i.createdAt < end)
}

/** Stablecoin dihitung 1:1 dengan USD. */
export function totals(items: Pick<AnalyticsItem, 'amountUi' | 'idr'>[]) {
  let usd = 0
  let idr = 0
  for (const i of items) {
    usd += i.amountUi
    idr += i.idr
  }
  return { usd, idr, count: items.length }
}

/** Perubahan persen terhadap periode sebelumnya. null bila periode sebelumnya kosong. */
export function changePct(current: number, previous: number): number | null {
  if (previous <= 0) return null
  return ((current - previous) / previous) * 100
}

/** Rata-rata rupiah per token, ditimbang nominal. Tanpa data: pakai kurs sekarang. */
export function averageRate(items: Pick<AnalyticsItem, 'amountUi' | 'idr'>[], fallback: number): number {
  const { usd, idr } = totals(items)
  return usd > 0 && idr > 0 ? idr / usd : fallback
}

/** Perkiraan biaya bank yang tidak dibayar (biaya jaringan Solana dianggap nol). */
export const bankFeeSaved = (idr: number, rate = BANK_FEE_RATE) => Math.max(0, idr * rate)

export type RecipientStat = {
  key: string
  /** Kosong untuk penerima tanpa nama dan untuk "lainnya"; label diisi di UI. */
  name: string
  address?: string
  usd: number
  idr: number
  count: number
  /** 0..1 dari total rupiah. */
  share: number
  others?: boolean
}

/** Kelompokkan per penerima (nama tanpa beda huruf besar, atau alamat wallet). */
export function byRecipient(items: AnalyticsItem[], top = TOP_RECIPIENTS): RecipientStat[] {
  const map = new Map<string, RecipientStat>()
  for (const i of items) {
    const name = i.recipientName.trim()
    const key = name ? `n:${name.toLowerCase()}` : i.toAddress ? `a:${i.toAddress}` : 'none'
    let r = map.get(key)
    if (!r) {
      r = { key, name, address: name ? undefined : i.toAddress, usd: 0, idr: 0, count: 0, share: 0 }
      map.set(key, r)
    }
    r.usd += i.amountUi
    r.idr += i.idr
    r.count += 1
  }
  const total = [...map.values()].reduce((s, r) => s + r.idr, 0)
  const rows = [...map.values()]
    .map((r) => ({ ...r, share: total > 0 ? r.idr / total : 0 }))
    .sort((a, b) => b.idr - a.idr || b.usd - a.usd)
  if (rows.length <= top) return rows
  const rest = rows.slice(top)
  const others: RecipientStat = {
    key: 'others',
    name: '',
    usd: rest.reduce((s, r) => s + r.usd, 0),
    idr: rest.reduce((s, r) => s + r.idr, 0),
    count: rest.reduce((s, r) => s + r.count, 0),
    share: rest.reduce((s, r) => s + r.share, 0),
    others: true,
  }
  return [...rows.slice(0, top), others]
}

export type MonthBucket = {
  /** Awal bulan lokal, detik unix. */
  start: number
  usd: number
  current: boolean
}

/** Total USD per bulan untuk `months` bulan terakhir, bulan ini paling kanan. */
export function monthlyBuckets(items: Pick<AnalyticsItem, 'createdAt' | 'amountUi'>[], months: number, now: Date): MonthBucket[] {
  const y = now.getFullYear()
  const m = now.getMonth()
  const out: MonthBucket[] = []
  for (let k = months - 1; k >= 0; k--) {
    const start = sec(new Date(y, m - k, 1))
    const end = sec(new Date(y, m - k + 1, 1))
    const usd = inRange(items, start, end).reduce((s, i) => s + i.amountUi, 0)
    out.push({ start, usd, current: k === 0 })
  }
  return out
}

export type AnalyticsSummary = {
  period: Period
  /** Awal periode berjalan, untuk label "Sent in December" / "Sent in 2026". */
  periodStart: number
  totalUsd: number
  totalIdr: number
  count: number
  claimed: number
  waiting: number
  changePct: number | null
  avgRate: number
  /** true bila avgRate dari kurs sekarang karena belum ada kiriman di periode ini. */
  avgRateIsFallback: boolean
  savedIdr: number
  recipients: RecipientStat[]
  buckets: MonthBucket[]
  /** Ada kiriman (selain yang ditarik) kapan pun. */
  hasHistory: boolean
}

export function summarize(items: AnalyticsItem[], period: Period, now: Date, currentRate: number): AnalyticsSummary {
  const sent = items.filter(countsAsSent)
  const b = periodBounds(period, now)
  const cur = inRange(sent, b.start, b.end)
  const prev = inRange(sent, b.prevStart, b.prevEnd)
  const t = totals(cur)
  const p = totals(prev)
  return {
    period,
    periodStart: b.start,
    totalUsd: t.usd,
    totalIdr: t.idr,
    count: t.count,
    claimed: cur.filter((i) => i.status === 'claimed' || i.status === 'sent').length,
    waiting: cur.filter((i) => i.status === 'waiting' || i.status === 'expired').length,
    changePct: changePct(t.usd, p.usd),
    avgRate: averageRate(cur, currentRate),
    avgRateIsFallback: !(t.usd > 0 && t.idr > 0),
    savedIdr: bankFeeSaved(t.idr),
    recipients: byRecipient(cur),
    buckets: monthlyBuckets(sent, period === 'month' ? 6 : 12, now),
    hasHistory: sent.length > 0,
  }
}

/** Statistik pribadi untuk layar Analytics. */
export function useAnalytics(period: Period) {
  const act = useActivity()
  const prices = usePrices('USD')
  const rate = prices.data?.usdcInIdr ?? 0
  // Waktu acuan diambil sekali saat layar dibuka, supaya render tetap murni.
  const [now] = useState(() => new Date())
  const api = useAnalyticsApi()
  // Kurs saat kirim dari backend (CoinGecko per jam) lebih tepat dan sama di semua perangkat.
  const items = useMemo(() => withRateAtSend(act.items, api.data?.transfers), [act.items, api.data])
  const summary = useMemo(() => summarize(items, period, now, rate), [items, period, now, rate])
  return {
    ...summary,
    currentRate: rate,
    isLoading: act.isLoading,
    isError: act.isError,
    refetch: act.refetch,
    connected: act.connected,
  }
}

type ApiTransfer = { pda: string; amount: number; rateIdrAtSend: number | null }
type AnalyticsApiResponse = { transfers: ApiTransfer[]; pricesAvailable: boolean }

/** Ganti perkiraan rupiah kiriman link dengan kurs saat kirim dari backend, bila ada. */
export function withRateAtSend<T extends Pick<ActivityItem, 'id' | 'kind' | 'amountUi' | 'idr'>>(
  items: T[],
  transfers: ApiTransfer[] | undefined,
): T[] {
  if (!transfers?.length) return items
  const byPda = new Map(transfers.map((t) => [t.pda, t.rateIdrAtSend]))
  return items.map((i) => {
    const r = i.kind === 'link' ? byPda.get(i.id) : null
    return r ? { ...i, idr: i.amountUi * r } : i
  })
}

/** GET /api/analytics?sender=. Tidak wajib: bila gagal, hitungan memakai data lokal. */
function useAnalyticsApi() {
  const { publicKey } = useWallet()
  const sender = publicKey?.toBase58() ?? ''
  return useQuery({
    queryKey: ['analytics', sender],
    enabled: !!publicKey,
    staleTime: 60_000,
    retry: 0,
    queryFn: ({ signal }) =>
      getJson<AnalyticsApiResponse>(`/api/analytics?sender=${encodeURIComponent(sender)}&months=12&tz=${-new Date().getTimezoneOffset()}`, signal),
  })
}
```

### `src/hooks/useBalance.ts`

```
import { useConnection } from '@solana/wallet-adapter-react'
import { useQuery } from '@tanstack/react-query'
import type { PublicKey } from '@solana/web3.js'
import { env } from '../lib/env'
import { ataOf } from '../lib/program'
import { queryKeys, STALE } from '../lib/queryKeys'

/**
 * ['balance', owner, mint], staleTime 0, refetchOnWindowFocus.
 * Mengembalikan saldo UI (angka desimal). ATA belum ada = 0.
 */
export function useBalance(owner: PublicKey | null | undefined, mint: PublicKey | null = env.usdcMint) {
  const { connection } = useConnection()
  return useQuery({
    queryKey: queryKeys.balance(owner?.toBase58() ?? '', mint?.toBase58() ?? 'none'),
    enabled: !!owner && !!mint,
    staleTime: STALE.balance,
    refetchOnWindowFocus: true,
    queryFn: async () => {
      const ata = ataOf(owner!, mint!)
      try {
        const res = await connection.getTokenAccountBalance(ata, 'confirmed')
        return { ui: res.value.uiAmount ?? 0, base: BigInt(res.value.amount), ata: ata.toBase58() }
      } catch {
        // Akun token belum dibuat.
        return { ui: 0, base: 0n, ata: ata.toBase58() }
      }
    },
  })
}
```

### `src/hooks/useCashout.ts`

```
import { useQuery } from '@tanstack/react-query'
import { type CashoutResponse, getJson } from '../lib/api'
import { type CashoutAsset, queryKeys, STALE } from '../lib/queryKeys'

/** ['cashout', asset], staleTime 5 menit. rows sudah diurutkan server (last terbesar, trust green dulu). */
export function useCashout(asset: CashoutAsset) {
  return useQuery({
    queryKey: queryKeys.cashout(asset),
    queryFn: ({ signal }) => getJson<CashoutResponse>(`/api/cashout?asset=${asset}`, signal),
    staleTime: STALE.cashout,
  })
}

/** Baris pertama = tempat cair paling untung. */
export function useBestCashout(asset: CashoutAsset = 'usdc') {
  const q = useCashout(asset)
  return { ...q, best: q.data?.rows[0] ?? null }
}
```

### `src/hooks/useChart.ts`

```
import { useQuery } from '@tanstack/react-query'
import { type ChartResponse, getJson } from '../lib/api'
import { queryKeys, STALE } from '../lib/queryKeys'

/** ['chart','idr',30], staleTime 1 jam. Hanya dipakai di layout desktop. */
export function useChart(enabled = true) {
  return useQuery({
    queryKey: queryKeys.chart(),
    queryFn: ({ signal }) => getJson<ChartResponse>('/api/chart?days=30', signal),
    staleTime: STALE.chart,
    enabled,
  })
}
```

### `src/hooks/useClaim.ts`

```
import { useConnection } from '@solana/wallet-adapter-react'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { ComputeBudgetProgram, type PublicKey, Transaction } from '@solana/web3.js'
import { useCallback, useState } from 'react'
import { type ClaimErrorCode, classifyClaimError } from '../components/claim/claimLogic'
import { postJson } from '../lib/api'
import { env } from '../lib/env'
import type { ClaimLink } from '../lib/link'
import { claimIx, type TransferAccount } from '../lib/program'
import { queryKeys } from '../lib/queryKeys'
import { TX_IDLE, type TxState } from '../lib/txStage'
import { useReadonlyProgram } from './useProgram'

export type ClaimVars = {
  link: ClaimLink
  transfer: TransferAccount
  /** Wallet penerima atau alamat deposit exchange (jaringan Solana). */
  recipient: PublicKey
}

export type ClaimOut = { signature: string; pda: string; recipient: string; mint: string }

/**
 * Klaim tanpa wallet (kontrak "Alur klaim tanpa wallet"):
 * 1. recentBlockhash dari RPC, tx = ComputeBudget + claim ix, feePayer = VITE_RELAYER_PUBKEY.
 * 2. partialSign dengan claim keypair, serialize({ requireAllSignatures: false }) base64.
 * 3. POST /api/claim/relay -> { signature }, lalu confirmTransaction dengan blockhash yang sama.
 * Tahap untuk TxProgress (tanpa signing): sending -> confirming -> success | expired | failed.
 * invalidate: transfer(pda), balance(recipient).
 */
export function useClaim() {
  const { connection } = useConnection()
  const program = useReadonlyProgram()
  const qc = useQueryClient()
  const [tx, setTx] = useState<TxState>(TX_IDLE)
  const [errorCode, setErrorCode] = useState<ClaimErrorCode | null>(null)

  const mutation = useMutation({
    mutationFn: async ({ link, transfer, recipient }: ClaimVars): Promise<ClaimOut> => {
      setErrorCode(null)
      setTx({ stage: 'sending', signature: null, error: null })
      const relayer = env.relayerPubkey
      if (!relayer) throw new Error('RELAYER_NOT_CONFIGURED')
      if (!link.claimKeypair.publicKey.equals(transfer.claimPubkey)) throw new Error('SEED_MISMATCH')

      const ix = await claimIx(program, {
        claimPubkey: link.claimKeypair.publicKey,
        payer: relayer,
        recipient,
        pda: link.pda,
        sender: transfer.sender,
        mint: transfer.mint,
      })
      const { blockhash, lastValidBlockHeight } = await connection.getLatestBlockhash('confirmed')
      const t = new Transaction({ feePayer: relayer, blockhash, lastValidBlockHeight })
      t.add(ComputeBudgetProgram.setComputeUnitLimit({ units: 120_000 }), ix)
      t.partialSign(link.claimKeypair)
      const b64 = t.serialize({ requireAllSignatures: false, verifySignatures: false }).toString('base64')

      const { signature } = await postJson<{ signature: string }>('/api/claim/relay', { tx: b64 })
      setTx({ stage: 'confirming', signature, error: null })

      const conf = await connection.confirmTransaction({ signature, blockhash, lastValidBlockHeight }, 'confirmed')
      if (conf.value.err) {
        const err = new Error(`TX_FAILED: ${JSON.stringify(conf.value.err)}`)
        ;(err as Error & { signature?: string }).signature = signature
        throw err
      }
      return { signature, pda: link.pda.toBase58(), recipient: recipient.toBase58(), mint: transfer.mint.toBase58() }
    },
    onSuccess: async (out) => {
      await Promise.all([
        qc.invalidateQueries({ queryKey: queryKeys.transfer(out.pda) }),
        qc.invalidateQueries({ queryKey: queryKeys.balance(out.recipient, out.mint) }),
      ])
      setTx({ stage: 'success', signature: out.signature, error: null })
    },
    onError: (err, vars) => {
      const { stage, code } = classifyClaimError(err)
      setErrorCode(code)
      // Status akun bisa saja sudah berubah (diklaim di tab lain, kedaluwarsa).
      void qc.invalidateQueries({ queryKey: queryKeys.transfer(vars.link.pda.toBase58()) })
      setTx((prev) => ({
        stage,
        signature: (err as { signature?: string }).signature ?? prev.signature,
        error: null,
      }))
    },
  })

  const resetTx = useCallback(() => {
    setTx(TX_IDLE)
    setErrorCode(null)
    mutation.reset()
  }, [mutation])

  return Object.assign(mutation, { tx, errorCode, resetTx })
}
```

### `src/hooks/useClaimLink.ts`

```
import { useMemo } from 'react'
import { useLocation } from 'react-router'
import { type ClaimLink, parseClaimLink } from '../lib/link'

/** Parse link klaim dari URL saat ini. Hash ikut dibawa saat pindah layar di alur klaim. */
export function useClaimLink(): { link: ClaimLink | null; error: string | null; hash: string } {
  const { pathname, hash } = useLocation()
  return useMemo(() => {
    try {
      return { link: parseClaimLink({ pathname, hash }), error: null, hash }
    } catch (e) {
      return { link: null, error: (e as Error).message, hash }
    }
  }, [pathname, hash])
}
```

### `src/hooks/useCreateTransfer.ts`

```
import { env } from '../lib/env'
import { buildClaimLink, claimKeypairFromSeed, type ClaimMeta, newClaimSeed } from '../lib/link'
import { createTransferIx } from '../lib/program'
import { queryKeys } from '../lib/queryKeys'
import { TOKENS, type TokenSymbol } from '../lib/tokens'
import { useTxMutation } from '../lib/useTxMutation'
import type { ExpiryDays } from '../stores/draft'
import { useSentStore } from '../stores/sent'
import { useWalletProgram } from './useProgram'

export type { ExpiryDays } from '../stores/draft'

export type CreateTransferVars = ClaimMeta & {
  /** Default USDC. */
  token?: TokenSymbol
  amountBase: bigint // base unit, 6 desimal
  expiresInDays: ExpiryDays
  currency: string
  localAmount: number
  idrEstimate: number
}

/**
 * Satu transaksi: create_transfer untuk USDC atau USDT. Seed klaim dibuat di browser
 * dan hanya disimpan di link (#k=...). Instruksi dibangun di sini (bukan createTransferIx)
 * supaya mint bisa dipilih.
 * invalidate: balance(sender, mint), transfers(sender).
 */
export function useCreateTransfer() {
  const program = useWalletProgram()
  const addSent = useSentStore((s) => s.add)

  return useTxMutation<CreateTransferVars, { pda: string; link: string; expiresAt: number; token: TokenSymbol }>({
    build: async (vars, { publicKey }) => {
      if (!program) throw new Error('WALLET_NOT_CONNECTED')
      const token = vars.token ?? 'USDC'
      const mint = TOKENS[token].mint
      if (!mint) throw new Error(`${token} is not available on devnet yet`)
      if (vars.amountBase <= 0n) throw new Error('InvalidAmount')
      if (vars.amountBase > env.maxAmountBase) throw new Error('AmountTooLarge')

      const seed = newClaimSeed()
      const claim = claimKeypairFromSeed(seed)
      // Program menerima expires_at - now antara 1 dan 30 hari (+60 detik toleransi).
      // +30 detik menutup jeda antara jam klien dan waktu blok.
      const expiresAt = Math.floor(Date.now() / 1000) + vars.expiresInDays * 86_400 + 30
      // createTransferIx (program thread) memakai mint pilihan dan menolak mint di luar allowlist program.
      const { ix, pda } = await createTransferIx(program, {
        sender: publicKey,
        claimPubkey: claim.publicKey,
        amountBase: vars.amountBase,
        expiresAt,
        mint,
      })

      const link = buildClaimLink({
        siteOrigin: window.location.origin,
        pda,
        seed,
        recipientName: vars.recipientName,
        senderName: vars.senderName,
        origin: vars.origin,
        message: vars.message,
      })
      return { instructions: [ix], result: { pda: pda.toBase58(), link, expiresAt, token } }
    },
    onConfirmed: (out, vars) =>
      addSent(out.pda, {
        link: out.link,
        currency: vars.currency,
        localAmount: vars.localAmount,
        idrEstimate: vars.idrEstimate,
        recipientName: vars.recipientName,
        senderName: vars.senderName,
        createdAt: Date.now(),
        token: out.token,
        kind: 'link',
        signature: out.signature,
        amountUi: Number(vars.amountBase) / 10 ** TOKENS[out.token].decimals,
        expiresAt: out.expiresAt,
      }),
    invalidate: (_vars, out, sender) => [
      queryKeys.balance(sender.toBase58(), (TOKENS[out.token].mint ?? env.usdcMint).toBase58()),
      queryKeys.transfers(sender.toBase58()),
    ],
  })
}
```

### `src/hooks/useDirectTransfer.ts`

```
import {
  createAssociatedTokenAccountIdempotentInstruction,
  createTransferCheckedInstruction,
  TOKEN_2022_PROGRAM_ID,
  TOKEN_PROGRAM_ID,
} from '@solana/spl-token'
import { PublicKey } from '@solana/web3.js'
import { env } from '../lib/env'
import { shortAddress } from '../lib/format'
import { ataOf } from '../lib/program'
import { queryKeys } from '../lib/queryKeys'
import { TOKENS, type TokenSymbol } from '../lib/tokens'
import { useTxMutation } from '../lib/useTxMutation'
import { useSentStore } from '../stores/sent'

export type DirectTransferVars = {
  token: TokenSymbol
  /** Alamat wallet tujuan (base58). */
  recipient: string
  amountBase: bigint
  idrEstimate: number
  /** Label opsional, mis. "Dad's wallet". */
  recipientName?: string
}

/**
 * Kirim langsung ke alamat: buat ATA penerima bila belum ada (dibayar pengirim),
 * lalu transferChecked dari ATA pengirim. Disimpan di store sent dengan key = signature.
 * invalidate: balance(sender, mint).
 */
export function useDirectTransfer() {
  const addSent = useSentStore((s) => s.add)

  return useTxMutation<DirectTransferVars, { token: TokenSymbol }>({
    build: async (vars, { publicKey, connection }) => {
      const info = TOKENS[vars.token]
      const mint = info.mint
      if (!mint) throw new Error(`${vars.token} is not available on devnet yet`)
      if (vars.amountBase <= 0n) throw new Error('InvalidAmount')
      if (vars.amountBase > env.maxAmountBase) throw new Error('AmountTooLarge')
      let recipient: PublicKey
      try {
        recipient = new PublicKey(vars.recipient)
      } catch {
        throw new Error('InvalidAddress')
      }
      if (recipient.equals(publicKey)) throw new Error('SameAddress')
      // Alamat akun token (bukan wallet) membuat dana nyangkut di ATA milik ATA.
      const owner = (await connection.getAccountInfo(recipient, 'confirmed'))?.owner
      if (owner && (owner.equals(TOKEN_PROGRAM_ID) || owner.equals(TOKEN_2022_PROGRAM_ID))) {
        throw new Error('This is a token account address. Ask for the Solana wallet address instead.')
      }

      const source = ataOf(publicKey, mint)
      const dest = ataOf(recipient, mint)
      return {
        instructions: [
          createAssociatedTokenAccountIdempotentInstruction(publicKey, dest, recipient, mint),
          createTransferCheckedInstruction(source, mint, dest, publicKey, vars.amountBase, info.decimals),
        ],
        result: { token: vars.token },
      }
    },
    onConfirmed: (out, vars) => {
      const amountUi = Number(vars.amountBase) / 10 ** TOKENS[vars.token].decimals
      addSent(out.signature, {
        link: '',
        currency: 'USD',
        localAmount: amountUi,
        idrEstimate: vars.idrEstimate,
        recipientName: vars.recipientName?.trim() || shortAddress(vars.recipient),
        createdAt: Date.now(),
        token: vars.token,
        kind: 'direct',
        toAddress: vars.recipient,
        signature: out.signature,
        amountUi,
      })
    },
    invalidate: (vars, _out, sender) => [
      queryKeys.balance(sender.toBase58(), (TOKENS[vars.token].mint ?? env.usdcMint).toBase58()),
      queryKeys.transfers(sender.toBase58()),
    ],
  })
}
```

### `src/hooks/usePortfolio.ts`

```
import { useWallet } from '@solana/wallet-adapter-react'
import { useQuery } from '@tanstack/react-query'
import { getJson, type PortfolioResponse } from '../lib/api'
import { queryKeys, STALE } from '../lib/queryKeys'

/**
 * ['portfolio', owner]: saldo USDC + USDT beserta nilai rupiah dari backend (/api/portfolio).
 * Saldo token tetap dari useTokenBalances (RPC langsung); hook ini dipakai untuk nilai IDR.
 * Di-invalidate otomatis oleh useTxMutation setelah transaksi.
 */
export function usePortfolio() {
  const { publicKey } = useWallet()
  const owner = publicKey?.toBase58() ?? ''
  return useQuery({
    queryKey: queryKeys.portfolio(owner),
    enabled: !!publicKey,
    staleTime: STALE.portfolio,
    refetchOnWindowFocus: true,
    retry: 1,
    queryFn: ({ signal }) => getJson<PortfolioResponse>(`/api/portfolio?owner=${encodeURIComponent(owner)}`, signal),
  })
}
```

### `src/hooks/usePrices.ts`

```
import { useQuery } from '@tanstack/react-query'
import { getJson, type PricesResponse } from '../lib/api'
import { type Currency, queryKeys, STALE } from '../lib/queryKeys'

/** ['prices', currency], staleTime 60 detik, refetchInterval 60 detik. */
export function usePrices(currency: Currency) {
  return useQuery({
    queryKey: queryKeys.prices(currency),
    queryFn: ({ signal }) =>
      getJson<PricesResponse>(`/api/prices?currency=${encodeURIComponent(currency)}`, signal),
    staleTime: STALE.prices,
    refetchInterval: STALE.prices,
  })
}
```

### `src/hooks/useProgram.ts`

```
import { useAnchorWallet, useConnection } from '@solana/wallet-adapter-react'
import { useMemo } from 'react'
import { readonlyProgram, walletProgram } from '../lib/program'

export function useReadonlyProgram() {
  const { connection } = useConnection()
  return useMemo(() => readonlyProgram(connection), [connection])
}

/** null bila wallet belum terhubung. */
export function useWalletProgram() {
  const { connection } = useConnection()
  const wallet = useAnchorWallet()
  return useMemo(() => (wallet ? walletProgram(connection, wallet) : null), [connection, wallet])
}
```

### `src/hooks/useQrScanner.ts`

```
import jsQR from 'jsqr'
import { useCallback, useEffect, useRef, useState } from 'react'

/**
 * Pemindai QR dari kamera belakang. Pakai BarcodeDetector bila browser punya,
 * selain itu jsQR di atas canvas. Stream kamera berhenti saat komponen dilepas.
 */
export type ScanStatus = 'starting' | 'scanning' | 'denied' | 'nocamera' | 'error'

type DetectedBarcode = { rawValue: string }
type BarcodeDetectorLike = { detect: (source: CanvasImageSource | ImageBitmap) => Promise<DetectedBarcode[]> }
type BarcodeDetectorCtor = new (opts?: { formats?: string[] }) => BarcodeDetectorLike
type TorchCapabilities = MediaTrackCapabilities & { torch?: boolean }

const SCAN_EVERY_MS = 180
const MAX_SIDE = 720

function makeDetector(): BarcodeDetectorLike | null {
  const Ctor = (globalThis as { BarcodeDetector?: BarcodeDetectorCtor }).BarcodeDetector
  if (!Ctor) return null
  try {
    return new Ctor({ formats: ['qr_code'] })
  } catch {
    return null
  }
}

/** Gambar sumber ke canvas (diperkecil) lalu baca dengan jsQR. */
function decodeWithJsQr(
  canvas: HTMLCanvasElement,
  source: CanvasImageSource,
  width: number,
  height: number,
  thorough: boolean,
): string | null {
  if (!width || !height) return null
  const scale = Math.min(1, MAX_SIDE / Math.max(width, height))
  const w = Math.round(width * scale)
  const h = Math.round(height * scale)
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) return null
  ctx.drawImage(source, 0, 0, w, h)
  const img = ctx.getImageData(0, 0, w, h)
  const code = jsQR(img.data, w, h, { inversionAttempts: thorough ? 'attemptBoth' : 'dontInvert' })
  return code?.data || null
}

function classify(err: unknown): ScanStatus {
  const name = (err as { name?: string } | null)?.name ?? ''
  if (name === 'NotAllowedError' || name === 'SecurityError' || name === 'PermissionDeniedError') return 'denied'
  if (name === 'NotFoundError' || name === 'OverconstrainedError' || name === 'DevicesNotFoundError') return 'nocamera'
  return 'error'
}

export function useQrScanner(onResult: (raw: string) => void) {
  const videoRef = useRef<HTMLVideoElement>(null)
  const canvasRef = useRef<HTMLCanvasElement | null>(null)
  const trackRef = useRef<MediaStreamTrack | null>(null)
  const resultRef = useRef(onResult)
  const [status, setStatus] = useState<ScanStatus>('starting')
  const [torchSupported, setTorchSupported] = useState(false)
  const [torchOn, setTorchOn] = useState(false)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    resultRef.current = onResult
  }, [onResult])

  const canvas = () => {
    if (!canvasRef.current) canvasRef.current = document.createElement('canvas')
    return canvasRef.current
  }

  useEffect(() => {
    let stopped = false
    let stream: MediaStream | null = null
    let timer: ReturnType<typeof setTimeout> | undefined
    const detector = makeDetector()
    const videoEl = videoRef.current

    const tick = async () => {
      if (stopped) return
      const video = videoRef.current
      if (video && video.readyState >= 2) {
        let raw: string | null = null
        try {
          if (detector) {
            const found = await detector.detect(video)
            raw = found[0]?.rawValue || null
          } else {
            raw = decodeWithJsQr(canvas(), video, video.videoWidth, video.videoHeight, false)
          }
        } catch {
          raw = null
        }
        if (raw && !stopped) resultRef.current(raw)
      }
      if (!stopped) timer = setTimeout(tick, SCAN_EVERY_MS)
    }

    const start = async () => {
      setStatus('starting')
      if (!navigator.mediaDevices?.getUserMedia) {
        setStatus('nocamera')
        return
      }
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: { ideal: 'environment' } },
          audio: false,
        })
      } catch (err) {
        if (!stopped) setStatus(classify(err))
        return
      }
      if (stopped) {
        stream.getTracks().forEach((t) => t.stop())
        return
      }
      const track = stream.getVideoTracks()[0] ?? null
      trackRef.current = track
      const caps = (track?.getCapabilities?.() ?? {}) as TorchCapabilities
      setTorchSupported(!!caps.torch)
      if (videoEl) {
        videoEl.srcObject = stream
        try {
          await videoEl.play()
        } catch {
          // Autoplay bisa ditolak sesaat, frame tetap dibaca setelah video siap.
        }
      }
      if (!stopped) {
        setStatus('scanning')
        tick()
      }
    }

    start()
    return () => {
      stopped = true
      if (timer) clearTimeout(timer)
      stream?.getTracks().forEach((t) => t.stop())
      trackRef.current = null
      if (videoEl) videoEl.srcObject = null
    }
  }, [attempt])

  const toggleTorch = useCallback(async () => {
    const track = trackRef.current
    if (!track) return
    const next = !torchOn
    try {
      await track.applyConstraints({ advanced: [{ torch: next } as MediaTrackConstraintSet] })
      setTorchOn(next)
    } catch {
      setTorchSupported(false)
    }
  }, [torchOn])

  /** Baca QR dari berkas gambar. null bila tidak ada QR. */
  const decodeFile = useCallback(async (file: File): Promise<string | null> => {
    const bitmap = await createImageBitmap(file)
    try {
      const detector = makeDetector()
      if (detector) {
        try {
          const found = await detector.detect(bitmap)
          if (found[0]?.rawValue) return found[0].rawValue
        } catch {
          // Lanjut ke jsQR.
        }
      }
      return decodeWithJsQr(canvas(), bitmap, bitmap.width, bitmap.height, true)
    } finally {
      bitmap.close()
    }
  }, [])

  const retry = useCallback(() => setAttempt((n) => n + 1), [])

  return { videoRef, status, decodeFile, retry, torchSupported, torchOn, toggleTorch }
}
```

### `src/hooks/useQuote.ts`

```
import { parseLocalNumber, toBase } from '../lib/format'
import type { Currency } from '../lib/queryKeys'
import { useChart } from './useChart'
import { usePrices } from './usePrices'

/** Hitung perkiraan: lokal -> USDC -> IDR, plus posisi kurs terhadap rata-rata 30 hari. */
export function useQuote(currency: Currency, localInput: string) {
  const prices = usePrices(currency)
  const chart = useChart()
  const local = parseLocalNumber(localInput)
  const p = prices.data
  const usdc = p && p.usdcInLocal > 0 ? local / p.usdcInLocal : 0
  const usdcRounded = Math.floor(usdc * 100) / 100 // 2 desimal untuk tampilan dan transaksi
  return {
    prices,
    chart,
    local,
    usdc: usdcRounded,
    amountBase: toBase(usdcRounded),
    idr: p ? usdcRounded * p.usdcInIdr : 0,
    rateIdr: p?.usdcInIdr ?? 0,
    deltaPct: chart.data?.deltaPct ?? null,
  }
}
```

### `src/hooks/useRefund.ts`

```
import { PublicKey } from '@solana/web3.js'
import { env } from '../lib/env'
import { refundIx } from '../lib/program'
import { queryKeys } from '../lib/queryKeys'
import { useTxMutation } from '../lib/useTxMutation'
import { useWalletProgram } from './useProgram'

export type RefundVars = {
  pda: string
  /** Mint token kiriman (base58). Kosong berarti USDC. */
  mint?: string
}

/**
 * refund(): hanya bila status Open dan now >= expires_at.
 * invalidate: transfer(pda), transfers(sender), balance(sender, mint kiriman).
 */
export function useRefund() {
  const program = useWalletProgram()
  return useTxMutation<RefundVars, { pda: string; mint: string }>({
    build: async ({ pda, mint }, { publicKey }) => {
      if (!program) throw new Error('WALLET_NOT_CONNECTED')
      const mintKey = mint ? new PublicKey(mint) : env.usdcMint
      const ix = await refundIx(program, { sender: publicKey, pda: new PublicKey(pda), mint: mintKey })
      return { instructions: [ix], result: { pda, mint: mintKey.toBase58() } }
    },
    invalidate: (_vars, out, sender) => [
      queryKeys.transfer(out.pda),
      queryKeys.transfers(sender.toBase58()),
      queryKeys.balance(sender.toBase58(), out.mint),
    ],
  })
}
```

### `src/hooks/useTokenBalances.ts`

```
import { useWallet } from '@solana/wallet-adapter-react'
import { TOKENS, type TokenSymbol } from '../lib/tokens'
import { useBalance } from './useBalance'

export type TokenBalance = { ui: number; base: bigint; isLoading: boolean; available: boolean }

/** Saldo USDC dan USDT wallet yang terhubung. Token tanpa mint di cluster ini: available=false. */
export function useTokenBalances() {
  const { publicKey } = useWallet()
  const usdc = useBalance(publicKey, TOKENS.USDC.mint)
  const usdt = useBalance(publicKey, TOKENS.USDT.mint)
  const pick = (q: typeof usdc, s: TokenSymbol): TokenBalance => ({
    ui: q.data?.ui ?? 0,
    base: q.data?.base ?? 0n,
    isLoading: !!publicKey && !!TOKENS[s].mint && q.isLoading,
    available: !!TOKENS[s].mint,
  })
  const byToken: Record<TokenSymbol, TokenBalance> = { USDC: pick(usdc, 'USDC'), USDT: pick(usdt, 'USDT') }
  return {
    byToken,
    /** Total dalam USD (stablecoin dihitung 1:1). */
    totalUsd: byToken.USDC.ui + byToken.USDT.ui,
    isLoading: byToken.USDC.isLoading || byToken.USDT.isLoading,
    isError: usdc.isError || usdt.isError,
    refetch: () => Promise.all([usdc.refetch(), usdt.refetch()]),
  }
}
```

### `src/hooks/useTransfer.ts`

```
import { useQuery } from '@tanstack/react-query'
import { PublicKey } from '@solana/web3.js'
import { statusOf } from '../lib/program'
import { queryKeys, STALE } from '../lib/queryKeys'
import { useReadonlyProgram } from './useProgram'

/**
 * ['transfer', pda], staleTime 10 detik, refetchInterval 10 detik HANYA selama status Open.
 * data null = akun tidak ditemukan (link salah atau program/cluster berbeda).
 */
export function useTransfer(pda: string | undefined) {
  const program = useReadonlyProgram()
  return useQuery({
    queryKey: queryKeys.transfer(pda ?? ''),
    enabled: !!pda,
    staleTime: STALE.transfer,
    queryFn: async () => {
      const account = await program.account.transfer.fetchNullable(new PublicKey(pda!), 'confirmed')
      return account
    },
    refetchInterval: (query) => {
      const acc = query.state.data
      return acc && statusOf(acc) === 'open' ? STALE.transfer : false
    },
  })
}
```

### `src/hooks/useTransfers.ts`

```
import { useQuery } from '@tanstack/react-query'
import type { PublicKey } from '@solana/web3.js'
import { queryKeys, STALE } from '../lib/queryKeys'
import { useReadonlyProgram } from './useProgram'

/**
 * ['transfers', sender], staleTime 30 detik, refetchOnWindowFocus.
 * memcmp offset 8 = field sender tepat setelah discriminator.
 */
export function useTransfers(sender: PublicKey | null | undefined) {
  const program = useReadonlyProgram()
  return useQuery({
    queryKey: queryKeys.transfers(sender?.toBase58() ?? ''),
    enabled: !!sender,
    staleTime: STALE.transfers,
    refetchOnWindowFocus: true,
    queryFn: async () => {
      const rows = await program.account.transfer.all([
        { memcmp: { offset: 8, bytes: sender!.toBase58() } },
      ])
      return rows
        .map((r) => ({ pda: r.publicKey.toBase58(), account: r.account }))
        .sort((a, b) => b.account.createdAt.toNumber() - a.account.createdAt.toNumber())
    },
  })
}
```

## Komponen bersama

### `src/components/AppShell.tsx`

```
import { useEffect } from 'react'
import { Outlet, useLocation } from 'react-router'
import { useLang } from '../lib/i18n'
import { BottomNav } from './BottomNav'
import { Sidebar } from './Sidebar'
import { cx } from './ui'

/**
 * Tiga varian layout:
 * - app: bottom nav mengambang (mobile) + sidebar (desktop). Home, Activity, Analytics, Profile.
 * - flow: tanpa bottom nav di mobile, sidebar di desktop, isi selebar 480. Alur Send.
 * - bare: tanpa nav sama sekali. Welcome, Connect, halaman klaim (penerima tanpa akun).
 */
export function AppShell({ variant = 'app' }: { variant?: 'app' | 'flow' | 'bare' }) {
  const { pathname } = useLocation()
  const lang = useLang((s) => s.lang)
  useEffect(() => {
    document.documentElement.lang = lang
  }, [lang])
  useEffect(() => {
    window.scrollTo(0, 0)
  }, [pathname])

  if (variant === 'bare') {
    return (
      <div className="min-h-dvh">
        <Outlet />
      </div>
    )
  }
  return (
    <div className="min-h-dvh">
      <div className="mx-auto flex max-w-desktop items-start gap-10 lg:px-10 lg:pt-6 lg:pb-14">
        <Sidebar />
        <main
          className={cx(
            'mx-auto flex min-h-dvh w-full min-w-0 flex-col px-5 pt-3 lg:min-h-0 lg:px-0 lg:pt-2',
            variant === 'app' ? 'max-w-mobile pb-[112px] lg:max-w-none lg:pb-0' : 'max-w-mobile pb-6 lg:max-w-[480px]',
          )}
        >
          <Outlet />
        </main>
      </div>
      {variant === 'app' && <BottomNav />}
    </div>
  )
}
```

### `src/components/BottomNav.tsx`

```
import { NavLink } from 'react-router'
import { common } from '../i18n/common'
import { useT } from '../lib/i18n'
import { Icon, type IconName } from './Icon'
import { cx } from './ui'

type Item = { to: string; icon: IconName; key: 'navHome' | 'navActivity' | 'navSend' | 'navAnalytics' | 'navProfile'; end?: boolean }
export const NAV_ITEMS: Item[] = [
  { to: '/', icon: 'home', key: 'navHome', end: true },
  { to: '/activity', icon: 'activity', key: 'navActivity' },
  { to: '/send', icon: 'send', key: 'navSend' },
  { to: '/analytics', icon: 'chart', key: 'navAnalytics' },
  { to: '/profile', icon: 'user', key: 'navProfile' },
]

/** Nav mengambang di bawah (mobile). Send di tengah, bulat hitam dengan panah kuning. */
export function BottomNav() {
  const t = useT(common)
  return (
    <nav
      aria-label={t('navMain')}
      className="fixed inset-x-4 bottom-4 z-30 mx-auto flex h-[72px] max-w-[448px] items-center justify-between rounded-[28px] bg-white/92 px-2.5 shadow-nav backdrop-blur lg:hidden"
      style={{ bottom: 'max(16px, env(safe-area-inset-bottom))' }}
    >
      {NAV_ITEMS.map((it) =>
        it.key === 'navSend' ? (
          <NavLink
            key={it.to}
            to={it.to}
            aria-label={t(it.key)}
            className="-mt-[26px] flex size-[60px] flex-none items-center justify-center rounded-full border-4 border-ground bg-ink text-yel shadow-send"
          >
            <Icon name="send" size={26} stroke={2.2} />
          </NavLink>
        ) : (
          <NavLink
            key={it.to}
            to={it.to}
            end={it.end}
            className={({ isActive }) =>
              cx('flex w-[60px] flex-col items-center gap-[3px] no-underline', isActive ? 'text-ink' : 'text-nav-idle')
            }
          >
            {({ isActive }) => (
              <>
                <Icon name={it.icon} size={22} stroke={isActive ? 2 : 1.8} />
                <span className={cx('text-[11px]', isActive ? 'font-bold' : 'font-semibold')}>{t(it.key)}</span>
              </>
            )}
          </NavLink>
        ),
      )}
    </nav>
  )
}
```

### `src/components/Brand.tsx`

```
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
```

### `src/components/Icon.tsx`

```
/* Ikon stroke 24px dari sistem desain v3 (tok3.py). */
import type { SVGProps } from 'react'

const P = {
  home: <><path d="M4 10.5L12 4l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5.5h-5V20H5a1 1 0 0 1-1-1z"/></>,
  activity: <><path d="M7 7h11"/><path d="M15 4l3 3-3 3"/><path d="M17 17H6"/><path d="M9 14l-3 3 3 3"/></>,
  send: <><path d="M7 17L17 7"/><path d="M8 7h9v9"/></>,
  chart: <><path d="M4 20h16"/><path d="M7 16v-5"/><path d="M12 16V7"/><path d="M17 16v-8"/></>,
  user: <><circle cx="12" cy="8.5" r="3.5"/><path d="M5 20c.8-3.6 3.6-5.5 7-5.5s6.2 1.9 7 5.5"/></>,
  bell: <><path d="M6 16.5V11a6 6 0 0 1 12 0v5.5l1.5 1.5h-15z"/><path d="M10 20.5a2.2 2.2 0 0 0 4 0"/></>,
  globe: <><circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17"/><path d="M12 3.5c2.4 2.5 3.5 5.3 3.5 8.5s-1.1 6-3.5 8.5c-2.4-2.5-3.5-5.3-3.5-8.5s1.1-6 3.5-8.5z"/></>,
  eyeoff: <><path d="M4 4l16 16"/><path d="M10.6 6.1A9.6 9.6 0 0 1 12 6c5 0 8.5 4.5 9 6-.3.9-1.2 2.3-2.6 3.6"/><path d="M6.6 7.6C4.7 8.9 3.4 10.7 3 12c.5 1.5 4 6 9 6 1.5 0 2.8-.4 4-1"/><path d="M9.9 10a3 3 0 0 0 4.1 4.1"/></>,
  copy: <><rect x="8.5" y="8.5" width="11" height="11" rx="2.5"/><path d="M15.5 8.5V6a1.5 1.5 0 0 0-1.5-1.5H6A1.5 1.5 0 0 0 4.5 6v8A1.5 1.5 0 0 0 6 15.5h2.5"/></>,
  plus: <><path d="M12 5v14"/><path d="M5 12h14"/></>,
  link: <><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/></>,
  down: <><path d="M17 7L7 17"/><path d="M16 17H7V8"/></>,
  wallet: <><path d="M4 7.5A2.5 2.5 0 0 1 6.5 5H17v3"/><rect x="4" y="8" width="16" height="11" rx="2.5"/><path d="M16 13.5h1"/></>,
  back: <><path d="M15 18l-6-6 6-6"/></>,
  chev: <><path d="M9 6l6 6-6 6"/></>,
  chevd: <><path d="M6 9l6 6 6-6"/></>,
  check: <><path d="M5 12.5l4.5 4.5L19 7.5"/></>,
  clock: <><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></>,
  undo: <><path d="M9 14L4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/></>,
  lock: <><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></>,
  wa: <><path d="M4 20l1.3-3.9A8 8 0 1 1 8 18.8L4 20z"/><path d="M9.5 9.5c.3 1.8 2.2 3.8 4 4.2l1-1 1.8.8"/></>,
  share: <><path d="M12 15V4"/><path d="M8 8l4-4 4 4"/><path d="M6 12v6.5A1.5 1.5 0 0 0 7.5 20h9a1.5 1.5 0 0 0 1.5-1.5V12"/></>,
  shield: <><path d="M12 3.5l7 2.8v5.2c0 4.3-2.9 7.6-7 9-4.1-1.4-7-4.7-7-9V6.3z"/><path d="M9 12l2 2 4-4"/></>,
  logout: <><path d="M14 8V6a1.5 1.5 0 0 0-1.5-1.5h-6A1.5 1.5 0 0 0 5 6v12a1.5 1.5 0 0 0 1.5 1.5h6A1.5 1.5 0 0 0 14 18v-2"/><path d="M10 12h10"/><path d="M17 9l3 3-3 3"/></>,
  mail: <><rect x="3.5" y="5.5" width="17" height="13" rx="2.5"/><path d="M4 7l8 6 8-6"/></>,
  users: <><circle cx="9" cy="9" r="3"/><path d="M3.5 19c.6-3 2.8-4.5 5.5-4.5s4.9 1.5 5.5 4.5"/><path d="M15.5 6.3a3 3 0 0 1 0 5.4"/><path d="M17.5 14.8c1.6.6 2.6 2 3 4.2"/></>,
  info: <><circle cx="12" cy="12" r="8.5"/><path d="M12 11v5"/><path d="M12 8h.01"/></>,
  trend: <><path d="M4 16l5-5 4 4 7-7"/><path d="M15 8h5v5"/></>,
  ext: <><path d="M14 5h5v5"/><path d="M19 5l-8 8"/><path d="M18 14v4.5A1.5 1.5 0 0 1 16.5 20h-11A1.5 1.5 0 0 1 4 18.5v-11A1.5 1.5 0 0 1 5.5 6H10"/></>,
  net: <><circle cx="12" cy="12" r="2.5"/><circle cx="5" cy="6" r="1.8"/><circle cx="19" cy="6" r="1.8"/><circle cx="12" cy="20" r="1.8"/><path d="M6.5 7l3.6 3.4"/><path d="M17.5 7l-3.6 3.4"/><path d="M12 14.5v3.7"/></>,
  gift: <><path d="M4 8h16a1 1 0 0 1 1 1v2a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z"/><path d="M12 8v13"/><path d="M19 12v7a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2v-7"/><path d="M7.5 8a2.5 2.5 0 0 1 0-5C10 3 12 8 12 8s2-5 4.5-5a2.5 2.5 0 0 1 0 5"/></>,
  scan: <><path d="M4 8V6a2 2 0 0 1 2-2h2"/><path d="M16 4h2a2 2 0 0 1 2 2v2"/><path d="M20 16v2a2 2 0 0 1-2 2h-2"/><path d="M8 20H6a2 2 0 0 1-2-2v-2"/><path d="M4 12h16"/></>,
  clip: <><path d="M9 3h6v4H9z"/><path d="M15 5h2a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h2"/></>,
  image: <><path d="M7 4h10a3 3 0 0 1 3 3v10a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V7a3 3 0 0 1 3-3z"/><path d="M9 7.5a1.5 1.5 0 1 1 0 3 1.5 1.5 0 0 1 0-3z"/><path d="M20 15l-4-4-9 9"/></>,
  flash: <><path d="M13 3L5 14h6l-1 7 8-11h-6z"/></>,
  x: <><path d="M6 6l12 12"/><path d="M18 6L6 18"/></>,
  back_kbd: <><path d="M9 6h10a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H9l-5-6z"/><path d="M12 10l4 4"/><path d="M16 10l-4 4"/></>,
  alert: <><path d="M12 4 3 19.5h18z" /><path d="M12 10v4.5" /><path d="M12 17.5h.01" /></>,
  refresh: <><path d="M19.5 12a7.5 7.5 0 1 1-2.2-5.3" /><path d="M19.5 4.5v4h-4" /></>,
  arrowRight: <><path d="M5 12h14" /><path d="M13 6l6 6-6 6" /></>,
  camera: <><path d="M4 8.5A1.5 1.5 0 0 1 5.5 7h2.2l1.5-2h5.6l1.5 2h2.2A1.5 1.5 0 0 1 20 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17.5z" /><circle cx="12" cy="13" r="3.5" /></>,
} as const

export type IconName = keyof typeof P

type Props = { name: IconName; size?: number; stroke?: number } & Omit<SVGProps<SVGSVGElement>, 'name' | 'stroke'>

export function Icon({ name, size = 22, stroke = 1.8, className, ...rest }: Props) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={stroke}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={className ? `flex-none ${className}` : "flex-none"}
      {...rest}
    >
      {P[name]}
    </svg>
  )
}
```

### `src/components/Sidebar.tsx`

```
import { useWallet } from '@solana/wallet-adapter-react'
import { NavLink } from 'react-router'
import { common } from '../i18n/common'
import { shortAddress } from '../lib/format'
import { useT } from '../lib/i18n'
import { Logo } from './Brand'
import { NAV_ITEMS } from './BottomNav'
import { Icon } from './Icon'
import { cx, LangSwitch } from './ui'

/** Sidebar desktop (lg ke atas), sticky. */
export function Sidebar() {
  const t = useT(common)
  const { publicKey } = useWallet()
  return (
    <aside className="sticky top-6 hidden min-h-[calc(100dvh-48px)] w-60 flex-none flex-col gap-8 rounded-[28px] bg-white/78 px-4 py-6 shadow-soft lg:flex">
      <NavLink to="/" className="px-2 no-underline">
        <Logo size={29} />
      </NavLink>
      <nav aria-label={t('navMain')} className="flex flex-col gap-1">
        {NAV_ITEMS.map((it) => (
          <NavLink
            key={it.to}
            to={it.to}
            end={it.end}
            className={({ isActive }) =>
              cx(
                'flex h-12 items-center gap-3 rounded-2xl px-4 text-[15px] no-underline',
                isActive ? 'bg-ink font-bold text-white' : 'font-semibold text-ink-2 hover:bg-fog',
              )
            }
          >
            <Icon name={it.icon} size={20} />
            {t(it.key)}
          </NavLink>
        ))}
      </nav>
      <div className="grow" />
      <div className="flex flex-col gap-3 px-1">
        {publicKey && (
          <span className="flex h-10 items-center gap-2 rounded-full bg-fog px-3.5 font-mono text-[13px] text-ink-2">
            <Icon name="wallet" size={16} />
            {shortAddress(publicKey.toBase58())}
          </span>
        )}
        <LangSwitch className="self-start" />
      </div>
    </aside>
  )
}
```

### `src/components/TokenSelect.tsx`

```
import { useEffect, useId, useRef, useState } from 'react'
import { useTokenBalances } from '../hooks/useTokenBalances'
import { tokenSelectDict } from '../i18n/tokenSelect'
import { formatAmount } from '../lib/format'
import { useT } from '../lib/i18n'
import { TOKEN_LIST, TOKENS, type TokenSymbol } from '../lib/tokens'
import { TokenIcon } from './Brand'
import { Icon } from './Icon'
import { cx, Skeleton } from './ui'

/**
 * Pil token (ikon + simbol + panah) yang membuka menu listbox berisi saldo.
 * Token tanpa mint di devnet tampil nonaktif.
 */
export function TokenSelect({
  value,
  onChange,
  className,
  align = 'left',
}: {
  value: TokenSymbol
  onChange: (t: TokenSymbol) => void
  className?: string
  align?: 'left' | 'right'
}) {
  const t = useT(tokenSelectDict)
  const [open, setOpen] = useState(false)
  const ref = useRef<HTMLDivElement>(null)
  const listId = useId()
  const { byToken } = useTokenBalances()

  useEffect(() => {
    if (!open) return
    const onDown = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false)
    }
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setOpen(false)
    document.addEventListener('mousedown', onDown)
    document.addEventListener('keydown', onKey)
    return () => {
      document.removeEventListener('mousedown', onDown)
      document.removeEventListener('keydown', onKey)
    }
  }, [open])

  return (
    <div ref={ref} className={cx('relative inline-block', className)}>
      <button
        type="button"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-label={`${t('chooseToken')}: ${value}`}
        onClick={() => setOpen((o) => !o)}
        className="inline-flex h-11 items-center gap-2 rounded-full border border-line bg-surface pr-3.5 pl-1.5 text-[15px] font-bold text-ink"
      >
        <TokenIcon token={value} size={32} />
        {value}
        <Icon name="chevd" size={18} className={cx('transition-transform', open && 'rotate-180')} />
      </button>
      {open && (
        <ul
          id={listId}
          role="listbox"
          aria-label={t('chooseToken')}
          className={cx(
            'absolute top-[calc(100%+8px)] z-30 m-0 w-64 animate-rise list-none rounded-[20px] bg-surface p-2 shadow-menu',
            align === 'right' ? 'right-0' : 'left-0',
          )}
        >
          {TOKEN_LIST.map((tok) => {
            const b = byToken[tok.symbol]
            const selected = tok.symbol === value
            return (
              <li key={tok.symbol} role="option" aria-selected={selected} aria-disabled={!b.available}>
                <button
                  type="button"
                  disabled={!b.available}
                  onClick={() => {
                    onChange(tok.symbol)
                    setOpen(false)
                  }}
                  className={cx(
                    'flex w-full items-center gap-3 rounded-[14px] px-2.5 py-2.5 text-left',
                    selected ? 'bg-fog' : 'hover:bg-fog',
                    !b.available && 'opacity-50',
                  )}
                >
                  <TokenIcon token={tok.symbol} size={36} />
                  <span className="min-w-0 flex-1">
                    <span className="block text-[15px] font-bold text-ink">{tok.symbol}</span>
                    <span className="block text-[13px] text-muted">{b.available ? TOKENS[tok.symbol].name : t('soon')}</span>
                  </span>
                  <span className="text-right">
                    {b.isLoading ? (
                      <Skeleton w={56} h={14} />
                    ) : (
                      <span className="num block text-sm font-semibold text-ink">{formatAmount(b.ui)}</span>
                    )}
                  </span>
                  {selected && <Icon name="check" size={18} stroke={2.4} className="text-green" />}
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </div>
  )
}
```

### `src/components/TransferRow.tsx`

```
import type { ReactNode } from 'react'
import { Link } from 'react-router'
import type { ActivityItem } from '../hooks/useActivity'
import { common } from '../i18n/common'
import { formatRp, formatShortDate, formatToken, shortAddress } from '../lib/format'
import { useT } from '../lib/i18n'
import { Avatar, cx, type PillKind } from './ui'

export const STATUS_PILL: Record<ActivityItem['status'], PillKind> = {
  waiting: 'wait',
  expired: 'exp',
  claimed: 'ok',
  refunded: 'back',
  sent: 'ok',
}

/** Sisa waktu klaim dalam kata. */
export function useTimeLeft() {
  const t = useT(common)
  return (expiresAt: number | null) => {
    if (!expiresAt) return ''
    const days = Math.floor((expiresAt - Date.now() / 1000) / 86_400)
    if (days >= 2) return t('daysLeft', { n: days })
    if (days === 1) return t('dayLeft')
    return t('hoursLeft')
  }
}

/**
 * Satu baris kiriman: avatar, nama, status, jumlah token dan rupiah.
 * Dipakai Home (Waiting to be claimed, Latest activity) dan Activity.
 */
export function TransferRow({
  item,
  to,
  subtitle,
  right,
  className,
}: {
  item: ActivityItem
  /** Tujuan saat baris diketuk. */
  to?: string
  /** Ganti teks kecil di bawah nama. */
  subtitle?: ReactNode
  /** Ganti kolom kanan. */
  right?: ReactNode
  className?: string
}) {
  const t = useT(common)
  const timeLeft = useTimeLeft()
  const name = item.recipientName || (item.toAddress ? shortAddress(item.toAddress) : t('noName'))
  const statusText = {
    waiting: t('statusWaiting'),
    expired: t('statusExpired'),
    claimed: t('statusClaimed'),
    refunded: t('statusRefunded'),
    sent: t('statusSent'),
  }[item.status]
  const sub =
    subtitle ??
    (item.status === 'waiting'
      ? `${statusText} · ${timeLeft(item.expiresAt)}`
      : `${statusText} · ${formatShortDate(item.createdAt)}`)

  const body = (
    <>
      <Avatar name={name} tone={item.status === 'waiting' ? 'yel' : 'mint'} />
      <span className="min-w-0 flex-1">
        <span className="block truncate text-[15px] font-bold text-ink">{name}</span>
        <span className="mt-0.5 flex items-center gap-1.5 text-[13px] text-muted">
          <span className="truncate">{sub}</span>
        </span>
      </span>
      {right ?? (
        <span className="text-right">
          <span className="num block text-[15px] font-bold text-ink">
            {item.status === 'refunded' ? '' : '-'}
            {formatToken(item.amountUi, item.token)}
          </span>
          <span className="num block text-[13px] text-muted">{formatRp(item.idr)}</span>
        </span>
      )}
    </>
  )
  const cls = cx(
    'flex min-h-[72px] items-center gap-3 rounded-row bg-surface px-3.5 py-3 text-left no-underline shadow-soft',
    className,
  )
  return to ? (
    <Link to={to} className={cls}>
      {body}
    </Link>
  ) : (
    <div className={cls}>{body}</div>
  )
}
```

### `src/components/TxProgress.tsx`

```
import { useEffect, useRef, type ReactNode } from 'react'
import { common } from '../i18n/common'
import { explorerTx } from '../lib/env'
import { useT } from '../lib/i18n'
import { isTxBusy, type TxState } from '../lib/txStage'
import { Icon } from './Icon'
import { Button, cx, Spinner } from './ui'

type Props = {
  tx: TxState
  /** Nama wallet untuk teks "Approve in Phantom". */
  walletName?: string
  onRetry?: () => void
  onClose: () => void
  /** Tombol di layar sukses (mis. "Share link"). Tanpa ini tampil tombol Done. */
  success?: ReactNode
  /** Ganti judul tahap tertentu, mis. { success: 'Money sent' }. */
  titles?: Partial<Record<TxState['stage'], string>>
  /** Tahap "signing" tidak dipakai (klaim lewat relay tanpa wallet). */
  noWallet?: boolean
}

const STEPS = ['signing', 'sending', 'confirming'] as const

/**
 * Lembar loading transaksi bertahap. Mobile: sheet dari bawah. Desktop: dialog di tengah.
 * Tahap: signing -> sending -> confirming -> success | rejected | expired | failed.
 */
export function TxProgress({ tx, walletName = 'your wallet', onRetry, onClose, success, titles, noWallet }: Props) {
  const t = useT(common)
  const ref = useRef<HTMLDivElement>(null)
  const busy = isTxBusy(tx.stage)

  useEffect(() => {
    if (tx.stage !== 'idle') ref.current?.focus()
  }, [tx.stage])

  useEffect(() => {
    if (tx.stage === 'idle') return
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !busy) onClose()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [tx.stage, busy, onClose])

  if (tx.stage === 'idle') return null

  const copy: Record<Exclude<TxState['stage'], 'idle'>, [string, string]> = {
    signing: [t('txSigning'), t('txSigningSub', { wallet: walletName })],
    sending: [t('txSending'), t('txSendingSub')],
    confirming: [t('txConfirming'), t('txConfirmingSub')],
    success: [t('txSuccess'), t('txSuccessSub')],
    rejected: [t('txRejected'), t('txRejectedSub')],
    expired: [t('txExpired'), t('txExpiredSub')],
    failed: [t('txFailed'), t('txFailedSub')],
  }
  const [title, body] = copy[tx.stage]
  const shownTitle = titles?.[tx.stage] ?? title
  const steps = noWallet ? STEPS.slice(1) : STEPS
  const reached = (s: (typeof STEPS)[number]) => {
    const order = ['signing', 'sending', 'confirming', 'success']
    const cur = order.indexOf(tx.stage)
    return cur > order.indexOf(s) || tx.stage === 'success'
  }
  const stepLabel = { signing: t('stepSign'), sending: t('stepSend'), confirming: t('stepConfirm') }

  const tone =
    tx.stage === 'success'
      ? 'bg-yel text-ink'
      : tx.stage === 'rejected'
        ? 'bg-fog text-ink-2'
        : tx.stage === 'expired'
          ? 'bg-amb-bg text-amb'
          : tx.stage === 'failed'
            ? 'bg-neg-soft text-neg'
            : 'bg-mint-soft text-green'

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-ink/40 lg:items-center"
      onClick={() => !busy && onClose()}
    >
      <div
        ref={ref}
        role="dialog"
        aria-modal="true"
        aria-labelledby="tx-title"
        aria-describedby="tx-body"
        tabIndex={-1}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-mobile animate-rise rounded-t-[28px] bg-surface px-6 pt-6 pb-[max(24px,env(safe-area-inset-bottom))] outline-none lg:rounded-[28px]"
      >
        <div className="flex flex-col items-center text-center">
          <span className={cx('flex size-16 items-center justify-center rounded-full', tone)}>
            {busy ? (
              <Spinner size={30} />
            ) : tx.stage === 'success' ? (
              <Icon name="check" size={30} stroke={2.4} />
            ) : tx.stage === 'expired' ? (
              <Icon name="clock" size={28} stroke={2} />
            ) : tx.stage === 'rejected' ? (
              <Icon name="x" size={28} stroke={2.2} />
            ) : (
              <Icon name="alert" size={28} stroke={2} />
            )}
          </span>
          <h2 id="tx-title" className="m-0 mt-4 text-[22px] font-bold tracking-[-0.02em]" aria-live="polite">
            {shownTitle}
          </h2>
          <p id="tx-body" className="m-0 mt-1.5 max-w-80 text-[15px] text-muted">
            {body}
          </p>
          {tx.stage === 'failed' && tx.error && (
            <p className="m-0 mt-2 max-w-80 font-mono text-xs break-all text-muted">{tx.error}</p>
          )}
        </div>

        {(busy || tx.stage === 'success') && (
          <ol className="m-0 mt-6 flex list-none items-center gap-2 p-0" aria-label="Progress">
            {steps.map((s, i) => {
              const done = reached(s)
              const active = tx.stage === s
              return (
                <li key={s} className="flex flex-1 items-center gap-2">
                  <span
                    className={cx(
                      'flex size-7 flex-none items-center justify-center rounded-full text-xs font-bold',
                      done ? 'bg-ink text-yel' : active ? 'bg-mint-soft text-green' : 'bg-fog text-muted',
                    )}
                    aria-current={active ? 'step' : undefined}
                  >
                    {done ? <Icon name="check" size={14} stroke={2.6} /> : active ? <Spinner size={14} /> : i + 1}
                  </span>
                  <span className={cx('text-[13px] font-semibold', done || active ? 'text-ink' : 'text-muted')}>
                    {stepLabel[s]}
                  </span>
                  {i < steps.length - 1 && <span className={cx('h-px flex-1', done ? 'bg-ink' : 'bg-line')} />}
                </li>
              )
            })}
          </ol>
        )}

        {tx.signature && (
          <a
            href={explorerTx(tx.signature)}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-5 flex h-11 items-center justify-center gap-2 rounded-full bg-fog text-sm font-semibold text-ink-2 no-underline"
          >
            {t('viewExplorer')}
            <Icon name="ext" size={16} />
          </a>
        )}

        <div className="mt-5 flex flex-col gap-2.5">
          {tx.stage === 'success' &&
            (success ?? (
              <Button onClick={onClose} kind="primary">
                {t('done')}
              </Button>
            ))}
          {(tx.stage === 'rejected' || tx.stage === 'expired' || tx.stage === 'failed') && (
            <>
              {onRetry && (
                <Button onClick={onRetry} icon="refresh">
                  {t('retry')}
                </Button>
              )}
              <Button onClick={onClose} kind="white">
                {t('close')}
              </Button>
            </>
          )}
        </div>
      </div>
    </div>
  )
}
```

### `src/components/ui.tsx`

Komponen dasar desain v3. Semua layar memakai ini supaya tampilan seragam.

```
/**
 * Komponen dasar desain v3. Semua layar memakai ini supaya tampilan seragam.
 * Pola: tombol pil, kartu putih radius 24 dengan bayangan lembut, baris 18.
 */
import type { ButtonHTMLAttributes, ReactNode } from 'react'
import { Link, type LinkProps, useNavigate } from 'react-router'
import { common } from '../i18n/common'
import { useLang, useT } from '../lib/i18n'
import { Icon, type IconName } from './Icon'

export const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ')

/* ---------- Tombol ---------- */
export type ButtonKind = 'primary' | 'yellow' | 'white' | 'ghost' | 'danger'
const KIND: Record<ButtonKind, string> = {
  primary: 'bg-ink text-white hover:bg-[#25302a] disabled:bg-[#9aa39e]',
  yellow: 'bg-yel text-ink hover:bg-[#dfe838] disabled:opacity-50',
  white: 'bg-surface text-ink border border-line hover:bg-fog disabled:opacity-50',
  ghost: 'bg-transparent text-ink hover:bg-white/60 disabled:opacity-50',
  danger: 'bg-neg text-white hover:bg-[#9a2019] disabled:opacity-50',
}
const SIZE = { lg: 'h-14 px-[22px] text-base', md: 'h-12 px-5 text-[15px]', sm: 'h-9 px-3.5 text-[13px]' }
const btnBase =
  'inline-flex items-center justify-center gap-2.5 whitespace-nowrap rounded-full font-bold no-underline transition-colors flex-none select-none'

type BtnProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  kind?: ButtonKind
  size?: keyof typeof SIZE
  block?: boolean
  icon?: IconName
  loading?: boolean
}
export function Button({ kind = 'primary', size = 'lg', block = true, icon, loading, className, children, disabled, ...rest }: BtnProps) {
  return (
    <button
      type="button"
      className={cx(btnBase, KIND[kind], SIZE[size], block && 'w-full', className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...rest}
    >
      {loading ? <Spinner size={18} /> : icon ? <Icon name={icon} size={20} stroke={2} /> : null}
      {children}
    </button>
  )
}

type LinkBtnProps = LinkProps & { kind?: ButtonKind; size?: keyof typeof SIZE; block?: boolean; icon?: IconName }
export function LinkButton({ kind = 'primary', size = 'lg', block = true, icon, className, children, ...rest }: LinkBtnProps) {
  return (
    <Link className={cx(btnBase, KIND[kind], SIZE[size], block && 'w-full', className)} {...rest}>
      {icon ? <Icon name={icon} size={20} stroke={2} /> : null}
      {children}
    </Link>
  )
}

/** Tombol ikon bulat 44px. Pakai `to` untuk link atau `onClick`. */
export function IconButton({
  name,
  label,
  to,
  onClick,
  dot,
  className,
}: {
  name: IconName
  label: string
  to?: string
  onClick?: () => void
  dot?: boolean
  className?: string
}) {
  const cls = cx(
    'relative inline-flex size-11 flex-none items-center justify-center rounded-full bg-white/85 text-ink shadow-soft no-underline',
    className,
  )
  const inner = (
    <>
      <Icon name={name} size={20} />
      {dot && <span className="absolute top-[9px] right-[10px] size-2 rounded-full border-2 border-white bg-neg" />}
    </>
  )
  return to ? (
    <Link to={to} aria-label={label} className={cls}>
      {inner}
    </Link>
  ) : (
    <button type="button" aria-label={label} onClick={onClick} className={cls}>
      {inner}
    </button>
  )
}

/** Header layar: tombol kembali, judul tengah, slot kanan. back = path, atau true untuk navigate(-1). */
export function TopBar({ title, back = true, right }: { title?: ReactNode; back?: string | boolean; right?: ReactNode }) {
  const t = useT(common)
  const navigate = useNavigate()
  return (
    <header className="flex h-[52px] flex-none items-center justify-between">
      {typeof back === 'string' ? (
        <IconButton name="back" label={t('back')} to={back} />
      ) : back ? (
        <IconButton name="back" label={t('back')} onClick={() => navigate(-1)} />
      ) : (
        <span className="w-11" />
      )}
      <span className="text-base font-bold">{title}</span>
      <span className="flex w-11 justify-end">{right}</span>
    </header>
  )
}

/* ---------- Kartu ---------- */
export function Card({ children, className, as: As = 'div' }: { children: ReactNode; className?: string; as?: 'div' | 'section' | 'article' }) {
  return <As className={cx('rounded-card bg-surface p-5 shadow-soft', className)}>{children}</As>
}

/** Bingkai putih radius 30 dengan isi kuning (kartu saldo, amplop). */
export function Frame({ children, className, footer }: { children: ReactNode; className?: string; footer?: ReactNode }) {
  return (
    <div className={cx('flex-none rounded-frame bg-surface p-2 shadow-soft', className)}>
      <div className="relative overflow-hidden rounded-card bg-yel">{children}</div>
      {footer}
    </div>
  )
}

/* ---------- Teks ---------- */
export function PageTitle({ children, className }: { children: ReactNode; className?: string }) {
  return <h1 className={cx('m-0 mt-5 text-[30px] leading-[1.12] font-bold tracking-[-0.035em]', className)}>{children}</h1>
}
export function Sub({ children, className }: { children: ReactNode; className?: string }) {
  return <p className={cx('m-0 mt-2 text-[15px] leading-normal text-muted', className)}>{children}</p>
}
export function SectionHead({ title, link, to, className }: { title: ReactNode; link?: ReactNode; to?: string; className?: string }) {
  return (
    <div className={cx('mt-7 mb-3 flex flex-none items-center justify-between', className)}>
      <h2 className="m-0 text-[17px] font-bold tracking-[-0.01em]">{title}</h2>
      {link && to && (
        <Link to={to} className="text-sm font-semibold text-green-m no-underline">
          {link}
        </Link>
      )}
    </div>
  )
}

/* ---------- Pil status dan chip ---------- */
export type PillKind = 'wait' | 'exp' | 'ok' | 'back' | 'best' | 'dark'
const PILL: Record<PillKind, string> = {
  wait: 'bg-amb-bg text-amb',
  exp: 'bg-neg-soft text-neg',
  ok: 'bg-mint-soft text-green',
  back: 'bg-fog text-ink-2',
  best: 'bg-yel text-ink',
  dark: 'bg-ink text-white',
}
export function Pill({ kind, children }: { kind: PillKind; children: ReactNode }) {
  return (
    <span className={cx('inline-flex h-6 flex-none items-center rounded-full px-2.5 text-xs font-bold whitespace-nowrap', PILL[kind])}>
      {children}
    </span>
  )
}

/** Deretan chip filter. */
export function Chips<T extends string>({
  items,
  value,
  onChange,
  label,
}: {
  items: { value: T; label: ReactNode }[]
  value: T
  onChange: (v: T) => void
  label: string
}) {
  return (
    <div role="group" aria-label={label} className="-mx-1 flex flex-none gap-2 overflow-x-auto px-1 pb-1">
      {items.map((it) => {
        const on = it.value === value
        return (
          <button
            key={it.value}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(it.value)}
            className={cx(
              'h-9 flex-none rounded-full border-0 px-3.5 text-[13px] font-bold whitespace-nowrap',
              on ? 'bg-ink text-white' : 'bg-white/85 text-ink-2 shadow-soft',
            )}
          >
            {it.label}
          </button>
        )
      })}
    </div>
  )
}

/** Segmented control dua/tiga opsi. */
export function Seg<T extends string>({
  items,
  value,
  onChange,
  label,
  className,
}: {
  items: { value: T; label: ReactNode }[]
  value: T
  onChange: (v: T) => void
  label: string
  className?: string
}) {
  return (
    <div role="group" aria-label={label} className={cx('flex flex-none gap-1 rounded-full bg-fog p-1', className)}>
      {items.map((it) => {
        const on = it.value === value
        return (
          <button
            key={it.value}
            type="button"
            aria-pressed={on}
            onClick={() => onChange(it.value)}
            className={cx(
              'flex h-10 flex-1 items-center justify-center gap-1.5 rounded-full border-0 text-sm font-bold',
              on ? 'bg-surface text-ink shadow-[0_1px_3px_rgba(37,71,60,.12)]' : 'bg-transparent text-muted',
            )}
          >
            {it.label}
          </button>
        )
      })}
    </div>
  )
}

/* ---------- Avatar ---------- */
export function Avatar({ name, size = 44, tone = 'mint' }: { name: string; size?: number; tone?: 'mint' | 'ink' | 'yel' | 'fog' }) {
  const tones = { mint: 'bg-mint text-green', ink: 'bg-ink text-yel', yel: 'bg-yel text-ink', fog: 'bg-fog text-ink-2' }
  const init = (name.trim()[0] ?? '?').toUpperCase()
  return (
    <span
      aria-hidden="true"
      className={cx('inline-flex flex-none items-center justify-center rounded-full font-bold', tones[tone])}
      style={{ width: size, height: size, fontSize: Math.round(size * 0.38) }}
    >
      {init}
    </span>
  )
}

/* ---------- Loading ---------- */
export function Spinner({ size = 20, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true" className={cx('animate-spin-slow flex-none', className)}>
      <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeOpacity=".2" strokeWidth="2.5" />
      <path d="M21 12a9 9 0 0 0-9-9" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" />
    </svg>
  )
}

/** Kotak skeleton. w/h dalam px atau string Tailwind lewat className. */
export function Skeleton({ className, w, h, round }: { className?: string; w?: number | string; h?: number | string; round?: boolean }) {
  return (
    <span
      aria-hidden="true"
      className={cx('skeleton block', round && 'rounded-full!', className)}
      style={{ width: w, height: h }}
    />
  )
}

/** Baris skeleton bentuk baris transaksi (avatar + dua baris teks + nominal). */
export function SkeletonRow() {
  return (
    <div className="flex flex-none items-center gap-3 rounded-row bg-surface px-3.5 py-3 shadow-soft" aria-hidden="true">
      <Skeleton w={42} h={42} round />
      <span className="flex flex-1 flex-col gap-2">
        <Skeleton w="40%" h={14} />
        <Skeleton w="60%" h={11} />
      </span>
      <span className="flex flex-col items-end gap-2">
        <Skeleton w={84} h={14} />
        <Skeleton w={56} h={11} />
      </span>
    </div>
  )
}

/** Wadah daftar yang sedang dimuat, dibacakan sekali oleh pembaca layar. */
export function LoadingList({ rows = 3, label }: { rows?: number; label: string }) {
  return (
    <div role="status" aria-label={label} className="flex flex-col gap-2.5">
      {Array.from({ length: rows }, (_, i) => (
        <SkeletonRow key={i} />
      ))}
    </div>
  )
}

/* ---------- Kosong dan error ---------- */
export function EmptyState({ icon = 'clock', title, body, action }: { icon?: IconName; title: ReactNode; body?: ReactNode; action?: ReactNode }) {
  return (
    <div className="flex flex-col items-center rounded-card bg-surface px-6 py-8 text-center shadow-soft">
      <span className="flex size-12 items-center justify-center rounded-full bg-mint-soft text-green">
        <Icon name={icon} size={22} />
      </span>
      <p className="m-0 mt-3 text-base font-bold">{title}</p>
      {body && <p className="m-0 mt-1 text-sm text-muted">{body}</p>}
      {action && <div className="mt-4 w-full max-w-60">{action}</div>}
    </div>
  )
}

export function ErrorState({ message, onRetry }: { message?: ReactNode; onRetry?: () => void }) {
  const t = useT(common)
  return (
    <div role="alert" className="flex items-center gap-3 rounded-row bg-neg-soft px-4 py-3 text-sm text-neg">
      <Icon name="alert" size={20} />
      <span className="flex-1">{message ?? t('loadError')}</span>
      {onRetry && (
        <button type="button" onClick={onRetry} className="h-9 rounded-full bg-white px-3 text-[13px] font-bold text-ink">
          {t('retry')}
        </button>
      )}
    </div>
  )
}

/* ---------- Footer data ---------- */
export function CoinGeckoFooter({ extra = true, align = 'center', className }: { extra?: boolean; align?: 'center' | 'left'; className?: string }) {
  const t = useT(common)
  return (
    <p className={cx('m-0 mt-3 flex-none text-xs text-muted', align === 'center' ? 'text-center' : 'text-left', className)}>
      <a href="https://www.coingecko.com" target="_blank" rel="noopener noreferrer" className="text-muted">
        {t('dataBy')}
      </a>
      {extra && ` · ${t('devnet')}`}
    </p>
  )
}

/* ---------- Bahasa ---------- */
export function LangSwitch({ className }: { className?: string }) {
  const { lang, setLang } = useLang()
  const t = useT(common)
  const item = (v: 'en' | 'id') => (
    <button
      type="button"
      aria-pressed={lang === v}
      onClick={() => setLang(v)}
      className={cx(
        'h-7 min-w-9 rounded-full border-0 px-2 text-xs font-bold tracking-[.02em]',
        lang === v ? 'bg-ink text-white' : 'bg-transparent text-muted',
      )}
    >
      {v.toUpperCase()}
    </button>
  )
  return (
    <div
      role="group"
      aria-label={t('language')}
      className={cx('inline-flex h-9 items-center gap-1 rounded-full bg-white/85 py-1 pr-1 pl-2.5 text-ink-2 shadow-soft', className)}
    >
      <Icon name="globe" size={16} />
      {item('en')}
      {item('id')}
    </div>
  )
}

/* ---------- Salin ---------- */
export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text)
    return true
  } catch {
    return false
  }
}
```

## IDL program

Hasil `anchor build` asli, disalin dengan `bun run idl:copy`. Berisi konstanta USDC\_MINT dan USDT\_MINT serta error 6008 MintNotAllowed.

### `src/idl/kirpul_escrow.json`

```
{
  "address": "GyCPwKaKJKWot8RSYxexAj7ATS5iKNV7XCXqr9ZzcXjN",
  "metadata": {
    "name": "kirpul_escrow",
    "version": "0.1.0",
    "spec": "0.1.0",
    "description": "Kirpul: escrow USDC/USDT berbasis link klaim"
  },
  "instructions": [
    {
      "name": "claim",
      "docs": [
        "Penerima (pemegang claim keypair) menarik dana ke ATA `recipient`.",
        "`payer` (relayer) membayar fee dan rent ATA penerima bila perlu."
      ],
      "discriminator": [
        62,
        198,
        214,
        193,
        213,
        159,
        108,
        210
      ],
      "accounts": [
        {
          "name": "claim",
          "signer": true
        },
        {
          "name": "payer",
          "docs": [
            "Relayer: fee payer transaksi dan payer rent ATA penerima."
          ],
          "writable": true,
          "signer": true
        },
        {
          "name": "recipient",
          "docs": [
            "Validasi kepemilikan dilakukan lewat constraint ATA pada `recipient_token`."
          ]
        },
        {
          "name": "transfer",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  116,
                  114,
                  97,
                  110,
                  115,
                  102,
                  101,
                  114
                ]
              },
              {
                "kind": "account",
                "path": "claim"
              }
            ]
          }
        },
        {
          "name": "sender",
          "writable": true
        },
        {
          "name": "mint"
        },
        {
          "name": "vault",
          "docs": [
            "ditutup) gagal dengan NotOpen, bukan AccountNotInitialized. Alamat dipaksa lewat",
            "constraint, isi divalidasi oleh SPL Token saat CPI."
          ],
          "writable": true
        },
        {
          "name": "recipient_token",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "account",
                "path": "recipient"
              },
              {
                "kind": "account",
                "path": "token_program"
              },
              {
                "kind": "account",
                "path": "mint"
              }
            ],
            "program": {
              "kind": "const",
              "value": [
                140,
                151,
                37,
                143,
                78,
                36,
                137,
                241,
                187,
                61,
                16,
                41,
                20,
                142,
                13,
                131,
                11,
                90,
                19,
                153,
                218,
                255,
                16,
                132,
                4,
                142,
                123,
                216,
                219,
                233,
                248,
                89
              ]
            }
          }
        },
        {
          "name": "token_program",
          "address": "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA"
        },
        {
          "name": "associated_token_program",
          "address": "ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL"
        },
        {
          "name": "system_program",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": []
    },
    {
      "name": "create_transfer",
      "docs": [
        "Pengirim mengunci `amount` USDC atau USDT ke vault milik PDA Transfer."
      ],
      "discriminator": [
        142,
        232,
        86,
        212,
        85,
        158,
        131,
        190
      ],
      "accounts": [
        {
          "name": "sender",
          "writable": true,
          "signer": true
        },
        {
          "name": "claim"
        },
        {
          "name": "mint"
        },
        {
          "name": "sender_token",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "account",
                "path": "sender"
              },
              {
                "kind": "account",
                "path": "token_program"
              },
              {
                "kind": "account",
                "path": "mint"
              }
            ],
            "program": {
              "kind": "const",
              "value": [
                140,
                151,
                37,
                143,
                78,
                36,
                137,
                241,
                187,
                61,
                16,
                41,
                20,
                142,
                13,
                131,
                11,
                90,
                19,
                153,
                218,
                255,
                16,
                132,
                4,
                142,
                123,
                216,
                219,
                233,
                248,
                89
              ]
            }
          }
        },
        {
          "name": "transfer",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  116,
                  114,
                  97,
                  110,
                  115,
                  102,
                  101,
                  114
                ]
              },
              {
                "kind": "account",
                "path": "claim"
              }
            ]
          }
        },
        {
          "name": "vault",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "account",
                "path": "transfer"
              },
              {
                "kind": "account",
                "path": "token_program"
              },
              {
                "kind": "account",
                "path": "mint"
              }
            ],
            "program": {
              "kind": "const",
              "value": [
                140,
                151,
                37,
                143,
                78,
                36,
                137,
                241,
                187,
                61,
                16,
                41,
                20,
                142,
                13,
                131,
                11,
                90,
                19,
                153,
                218,
                255,
                16,
                132,
                4,
                142,
                123,
                216,
                219,
                233,
                248,
                89
              ]
            }
          }
        },
        {
          "name": "token_program",
          "address": "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA"
        },
        {
          "name": "associated_token_program",
          "address": "ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL"
        },
        {
          "name": "system_program",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": [
        {
          "name": "amount",
          "type": "u64"
        },
        {
          "name": "expires_at",
          "type": "i64"
        }
      ]
    },
    {
      "name": "refund",
      "docs": [
        "Pengirim menarik kembali dana setelah expiry bila belum diklaim."
      ],
      "discriminator": [
        2,
        96,
        183,
        251,
        63,
        208,
        46,
        46
      ],
      "accounts": [
        {
          "name": "sender",
          "writable": true,
          "signer": true,
          "relations": [
            "transfer"
          ]
        },
        {
          "name": "transfer",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  116,
                  114,
                  97,
                  110,
                  115,
                  102,
                  101,
                  114
                ]
              },
              {
                "kind": "account",
                "path": "transfer.claim_pubkey",
                "account": "Transfer"
              }
            ]
          }
        },
        {
          "name": "mint"
        },
        {
          "name": "vault",
          "writable": true
        },
        {
          "name": "sender_token",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "account",
                "path": "sender"
              },
              {
                "kind": "account",
                "path": "token_program"
              },
              {
                "kind": "account",
                "path": "mint"
              }
            ],
            "program": {
              "kind": "const",
              "value": [
                140,
                151,
                37,
                143,
                78,
                36,
                137,
                241,
                187,
                61,
                16,
                41,
                20,
                142,
                13,
                131,
                11,
                90,
                19,
                153,
                218,
                255,
                16,
                132,
                4,
                142,
                123,
                216,
                219,
                233,
                248,
                89
              ]
            }
          }
        },
        {
          "name": "token_program",
          "address": "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA"
        },
        {
          "name": "associated_token_program",
          "address": "ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL"
        },
        {
          "name": "system_program",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": []
    }
  ],
  "accounts": [
    {
      "name": "Transfer",
      "discriminator": [
        175,
        196,
        153,
        160,
        209,
        90,
        145,
        151
      ]
    }
  ],
  "errors": [
    {
      "code": 6000,
      "name": "InvalidAmount",
      "msg": "Jumlah harus lebih dari 0"
    },
    {
      "code": 6001,
      "name": "AmountTooLarge",
      "msg": "Jumlah melebihi batas 100 USDC/USDT"
    },
    {
      "code": 6002,
      "name": "InvalidExpiry",
      "msg": "Masa berlaku harus antara 1 dan 30 hari"
    },
    {
      "code": 6003,
      "name": "InvalidMint",
      "msg": "Mint tidak valid (harus 6 desimal dan sesuai transfer)"
    },
    {
      "code": 6004,
      "name": "NotOpen",
      "msg": "Transfer sudah tidak berstatus Open"
    },
    {
      "code": 6005,
      "name": "Expired",
      "msg": "Transfer sudah kedaluwarsa"
    },
    {
      "code": 6006,
      "name": "NotExpired",
      "msg": "Transfer belum kedaluwarsa"
    },
    {
      "code": 6007,
      "name": "Unauthorized",
      "msg": "Penandatangan tidak berhak"
    },
    {
      "code": 6008,
      "name": "MintNotAllowed",
      "msg": "Mint tidak diizinkan (hanya USDC atau USDT)"
    }
  ],
  "types": [
    {
      "name": "Transfer",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "sender",
            "docs": [
              "Offset 8, tepat setelah discriminator. Dipakai memcmp riwayat pengirim."
            ],
            "type": "pubkey"
          },
          {
            "name": "claim_pubkey",
            "type": "pubkey"
          },
          {
            "name": "mint",
            "type": "pubkey"
          },
          {
            "name": "amount",
            "type": "u64"
          },
          {
            "name": "created_at",
            "type": "i64"
          },
          {
            "name": "expires_at",
            "type": "i64"
          },
          {
            "name": "status",
            "type": {
              "defined": {
                "name": "TransferStatus"
              }
            }
          },
          {
            "name": "bump",
            "type": "u8"
          }
        ]
      }
    },
    {
      "name": "TransferStatus",
      "type": {
        "kind": "enum",
        "variants": [
          {
            "name": "Open"
          },
          {
            "name": "Claimed"
          },
          {
            "name": "Refunded"
          }
        ]
      }
    }
  ],
  "constants": [
    {
      "name": "MAX_AMOUNT",
      "docs": [
        "Batas maksimum 100 token (USDC dan USDT sama-sama 6 desimal)."
      ],
      "type": "u64",
      "value": "100000000"
    },
    {
      "name": "TRANSFER_SEED",
      "type": "bytes",
      "value": "[116, 114, 97, 110, 115, 102, 101, 114]"
    },
    {
      "name": "USDC_DECIMALS",
      "docs": [
        "Desimal mint yang diterima (USDC dan USDT)."
      ],
      "type": "u8",
      "value": "6"
    },
    {
      "name": "USDC_MINT",
      "docs": [
        "Mint yang boleh dipakai create_transfer. Default devnet; build dengan",
        "`--features mainnet` untuk alamat mainnet."
      ],
      "type": "pubkey",
      "value": "4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU"
    },
    {
      "name": "USDT_MINT",
      "type": "pubkey",
      "value": "9S3jmWL5sfXAM23sNApzkU2oZu2XCVwvhUkKxd8fjF1L"
    }
  ]
}
```

### `src/idl/kirpul_escrow.ts`

Program IDL in camelCase format in order to be used in JS/TS.

```
/**
 * Program IDL in camelCase format in order to be used in JS/TS.
 *
 * Note that this is only a type helper and is not the actual IDL. The original
 * IDL can be found at `target/idl/kirpul_escrow.json`.
 */
export type KirpulEscrow = {
  "address": "GyCPwKaKJKWot8RSYxexAj7ATS5iKNV7XCXqr9ZzcXjN",
  "metadata": {
    "name": "kirpulEscrow",
    "version": "0.1.0",
    "spec": "0.1.0",
    "description": "Kirpul: escrow USDC/USDT berbasis link klaim"
  },
  "instructions": [
    {
      "name": "claim",
      "docs": [
        "Penerima (pemegang claim keypair) menarik dana ke ATA `recipient`.",
        "`payer` (relayer) membayar fee dan rent ATA penerima bila perlu."
      ],
      "discriminator": [
        62,
        198,
        214,
        193,
        213,
        159,
        108,
        210
      ],
      "accounts": [
        {
          "name": "claim",
          "signer": true
        },
        {
          "name": "payer",
          "docs": [
            "Relayer: fee payer transaksi dan payer rent ATA penerima."
          ],
          "writable": true,
          "signer": true
        },
        {
          "name": "recipient",
          "docs": [
            "Validasi kepemilikan dilakukan lewat constraint ATA pada `recipient_token`."
          ]
        },
        {
          "name": "transfer",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  116,
                  114,
                  97,
                  110,
                  115,
                  102,
                  101,
                  114
                ]
              },
              {
                "kind": "account",
                "path": "claim"
              }
            ]
          }
        },
        {
          "name": "sender",
          "writable": true
        },
        {
          "name": "mint"
        },
        {
          "name": "vault",
          "docs": [
            "ditutup) gagal dengan NotOpen, bukan AccountNotInitialized. Alamat dipaksa lewat",
            "constraint, isi divalidasi oleh SPL Token saat CPI."
          ],
          "writable": true
        },
        {
          "name": "recipientToken",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "account",
                "path": "recipient"
              },
              {
                "kind": "account",
                "path": "tokenProgram"
              },
              {
                "kind": "account",
                "path": "mint"
              }
            ],
            "program": {
              "kind": "const",
              "value": [
                140,
                151,
                37,
                143,
                78,
                36,
                137,
                241,
                187,
                61,
                16,
                41,
                20,
                142,
                13,
                131,
                11,
                90,
                19,
                153,
                218,
                255,
                16,
                132,
                4,
                142,
                123,
                216,
                219,
                233,
                248,
                89
              ]
            }
          }
        },
        {
          "name": "tokenProgram",
          "address": "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA"
        },
        {
          "name": "associatedTokenProgram",
          "address": "ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL"
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": []
    },
    {
      "name": "createTransfer",
      "docs": [
        "Pengirim mengunci `amount` USDC atau USDT ke vault milik PDA Transfer."
      ],
      "discriminator": [
        142,
        232,
        86,
        212,
        85,
        158,
        131,
        190
      ],
      "accounts": [
        {
          "name": "sender",
          "writable": true,
          "signer": true
        },
        {
          "name": "claim"
        },
        {
          "name": "mint"
        },
        {
          "name": "senderToken",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "account",
                "path": "sender"
              },
              {
                "kind": "account",
                "path": "tokenProgram"
              },
              {
                "kind": "account",
                "path": "mint"
              }
            ],
            "program": {
              "kind": "const",
              "value": [
                140,
                151,
                37,
                143,
                78,
                36,
                137,
                241,
                187,
                61,
                16,
                41,
                20,
                142,
                13,
                131,
                11,
                90,
                19,
                153,
                218,
                255,
                16,
                132,
                4,
                142,
                123,
                216,
                219,
                233,
                248,
                89
              ]
            }
          }
        },
        {
          "name": "transfer",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  116,
                  114,
                  97,
                  110,
                  115,
                  102,
                  101,
                  114
                ]
              },
              {
                "kind": "account",
                "path": "claim"
              }
            ]
          }
        },
        {
          "name": "vault",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "account",
                "path": "transfer"
              },
              {
                "kind": "account",
                "path": "tokenProgram"
              },
              {
                "kind": "account",
                "path": "mint"
              }
            ],
            "program": {
              "kind": "const",
              "value": [
                140,
                151,
                37,
                143,
                78,
                36,
                137,
                241,
                187,
                61,
                16,
                41,
                20,
                142,
                13,
                131,
                11,
                90,
                19,
                153,
                218,
                255,
                16,
                132,
                4,
                142,
                123,
                216,
                219,
                233,
                248,
                89
              ]
            }
          }
        },
        {
          "name": "tokenProgram",
          "address": "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA"
        },
        {
          "name": "associatedTokenProgram",
          "address": "ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL"
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": [
        {
          "name": "amount",
          "type": "u64"
        },
        {
          "name": "expiresAt",
          "type": "i64"
        }
      ]
    },
    {
      "name": "refund",
      "docs": [
        "Pengirim menarik kembali dana setelah expiry bila belum diklaim."
      ],
      "discriminator": [
        2,
        96,
        183,
        251,
        63,
        208,
        46,
        46
      ],
      "accounts": [
        {
          "name": "sender",
          "writable": true,
          "signer": true,
          "relations": [
            "transfer"
          ]
        },
        {
          "name": "transfer",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  116,
                  114,
                  97,
                  110,
                  115,
                  102,
                  101,
                  114
                ]
              },
              {
                "kind": "account",
                "path": "transfer.claimPubkey",
                "account": "transfer"
              }
            ]
          }
        },
        {
          "name": "mint"
        },
        {
          "name": "vault",
          "writable": true
        },
        {
          "name": "senderToken",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "account",
                "path": "sender"
              },
              {
                "kind": "account",
                "path": "tokenProgram"
              },
              {
                "kind": "account",
                "path": "mint"
              }
            ],
            "program": {
              "kind": "const",
              "value": [
                140,
                151,
                37,
                143,
                78,
                36,
                137,
                241,
                187,
                61,
                16,
                41,
                20,
                142,
                13,
                131,
                11,
                90,
                19,
                153,
                218,
                255,
                16,
                132,
                4,
                142,
                123,
                216,
                219,
                233,
                248,
                89
              ]
            }
          }
        },
        {
          "name": "tokenProgram",
          "address": "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA"
        },
        {
          "name": "associatedTokenProgram",
          "address": "ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL"
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": []
    }
  ],
  "accounts": [
    {
      "name": "transfer",
      "discriminator": [
        175,
        196,
        153,
        160,
        209,
        90,
        145,
        151
      ]
    }
  ],
  "errors": [
    {
      "code": 6000,
      "name": "invalidAmount",
      "msg": "Jumlah harus lebih dari 0"
    },
    {
      "code": 6001,
      "name": "amountTooLarge",
      "msg": "Jumlah melebihi batas 100 USDC/USDT"
    },
    {
      "code": 6002,
      "name": "invalidExpiry",
      "msg": "Masa berlaku harus antara 1 dan 30 hari"
    },
    {
      "code": 6003,
      "name": "invalidMint",
      "msg": "Mint tidak valid (harus 6 desimal dan sesuai transfer)"
    },
    {
      "code": 6004,
      "name": "notOpen",
      "msg": "Transfer sudah tidak berstatus Open"
    },
    {
      "code": 6005,
      "name": "expired",
      "msg": "Transfer sudah kedaluwarsa"
    },
    {
      "code": 6006,
      "name": "notExpired",
      "msg": "Transfer belum kedaluwarsa"
    },
    {
      "code": 6007,
      "name": "unauthorized",
      "msg": "Penandatangan tidak berhak"
    },
    {
      "code": 6008,
      "name": "mintNotAllowed",
      "msg": "Mint tidak diizinkan (hanya USDC atau USDT)"
    }
  ],
  "types": [
    {
      "name": "transfer",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "sender",
            "docs": [
              "Offset 8, tepat setelah discriminator. Dipakai memcmp riwayat pengirim."
            ],
            "type": "pubkey"
          },
          {
            "name": "claimPubkey",
            "type": "pubkey"
          },
          {
            "name": "mint",
            "type": "pubkey"
          },
          {
            "name": "amount",
            "type": "u64"
          },
          {
            "name": "createdAt",
            "type": "i64"
          },
          {
            "name": "expiresAt",
            "type": "i64"
          },
          {
            "name": "status",
            "type": {
              "defined": {
                "name": "transferStatus"
              }
            }
          },
          {
            "name": "bump",
            "type": "u8"
          }
        ]
      }
    },
    {
      "name": "transferStatus",
      "type": {
        "kind": "enum",
        "variants": [
          {
            "name": "open"
          },
          {
            "name": "claimed"
          },
          {
            "name": "refunded"
          }
        ]
      }
    }
  ],
  "constants": [
    {
      "name": "maxAmount",
      "docs": [
        "Batas maksimum 100 token (USDC dan USDT sama-sama 6 desimal)."
      ],
      "type": "u64",
      "value": "100000000"
    },
    {
      "name": "transferSeed",
      "type": "bytes",
      "value": "[116, 114, 97, 110, 115, 102, 101, 114]"
    },
    {
      "name": "usdcDecimals",
      "docs": [
        "Desimal mint yang diterima (USDC dan USDT)."
      ],
      "type": "u8",
      "value": "6"
    },
    {
      "name": "usdcMint",
      "docs": [
        "Mint yang boleh dipakai create_transfer. Default devnet; build dengan",
        "`--features mainnet` untuk alamat mainnet."
      ],
      "type": "pubkey",
      "value": "4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU"
    },
    {
      "name": "usdtMint",
      "type": "pubkey",
      "value": "9S3jmWL5sfXAM23sNApzkU2oZu2XCVwvhUkKxd8fjF1L"
    }
  ]
};
```
