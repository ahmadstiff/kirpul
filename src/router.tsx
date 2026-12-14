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
