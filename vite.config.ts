import { defineConfig } from 'vite'

// Keep Solana deployment artifacts and local tooling outside Vite's file server.
export default defineConfig({
  server: {
    fs: {
      deny: [
        '.env', '.env.*', '*.{crt,pem}', '**/.git/**',
        '**/target/**', '**/*keypair*.json', '**/*.key', '**/.vercel/**',
      ],
    },
  },
})
