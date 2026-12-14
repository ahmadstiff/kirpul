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
