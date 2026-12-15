import { createBrowserRouter } from 'react-router'
import { AppShell } from './components/AppShell'

/** Halaman di-lazy-load agar bundle awal kecil. */
const page = (load: () => Promise<{ default: React.ComponentType }>) => async () => ({
  Component: (await load()).default,
})

const flow = { shell: 'flow' }

/**
 * Tiga varian shell (app dan flow berbagi satu layout route, dipilih lewat `handle`):
 * - app: sidebar desktop + bottom nav mobile (Home, Activity, Analytics, Profile)
 * - flow: sidebar desktop, tanpa bottom nav (alur Send, Connect)
 * - bare: layar penuh tanpa navigasi (Welcome, alur klaim penerima)
 */
export const router = createBrowserRouter([
  {
    element: <AppShell />,
    children: [
      { path: '/', lazy: page(() => import('./routes/Home')) },
      { path: '/activity', lazy: page(() => import('./routes/Activity')) },
      { path: '/analytics', lazy: page(() => import('./routes/Analytics')) },
      { path: '/profile', lazy: page(() => import('./routes/Profile')) },
      { path: '/connect', lazy: page(() => import('./routes/Connect')), handle: flow },
      { path: '/send', lazy: page(() => import('./routes/SendToken')), handle: flow },
      { path: '/send/recipient', lazy: page(() => import('./routes/SendRecipient')), handle: flow },
      { path: '/send/address', lazy: page(() => import('./routes/SendAddress')), handle: flow },
      { path: '/send/scan', lazy: page(() => import('./routes/SendScan')), handle: flow },
      { path: '/send/amount', lazy: page(() => import('./routes/SendAmount')), handle: flow },
      { path: '/send/review', lazy: page(() => import('./routes/SendReview')), handle: flow },
      { path: '/send/share/:pda', lazy: page(() => import('./routes/SendShare')), handle: flow },
    ],
  },
  {
    element: <AppShell bare />,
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
