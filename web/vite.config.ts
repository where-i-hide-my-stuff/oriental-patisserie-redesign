import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, Plugin } from 'vite';

// Headers for the static version on Cloudflare. The full website gets its own from the server.
// noindex keeps the test website out of Google: remove that line when the shop opens it to customers
const headers = `/*
  X-Robots-Tag: noindex
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
  Content-Security-Policy: default-src 'self'; img-src 'self' data:; font-src 'self' data:; style-src 'self' 'unsafe-inline'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'
`;
const cloudflare: Plugin = {
  name: 'cloudflare-headers',
  generateBundle() {
    this.emitFile({ type: 'asset', fileName: '_headers', source: headers });
  },
};

// Cloudflare sets one of these when it builds. There is no server there, so it always gets the static version
const onCloudflare = Boolean(process.env.WORKERS_CI || process.env.CF_PAGES);

export default defineConfig(({ mode, command }) => ({
  mode: command === 'build' && onCloudflare ? 'static' : mode,
  plugins: [react(), tailwindcss(), (mode === 'static' || onCloudflare) && cloudflare],
  server: { proxy: { '/api': 'http://localhost:3000' } },
}));
