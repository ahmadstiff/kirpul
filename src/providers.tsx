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
