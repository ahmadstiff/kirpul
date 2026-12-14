// Server lokal: bun run dev:api. Vite dev server mem-proxy /api ke port ini.
import { app } from './app'

const server = Bun.serve({ port: Number(process.env.PORT ?? 8787), fetch: app.fetch })
console.log(`Kirpul API lokal di http://localhost:${server.port}/api`)
