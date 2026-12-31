import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import type { Plugin } from 'vite';
import productPreview from './api/product-preview.ts';

function localProductPreview(): Plugin {
  return {
    name: 'local-product-preview',
    configureServer(server) {
      server.middlewares.use('/api/product-preview', (req, res, next) => {
        productPreview(req, res).catch(next);
      });
    },
  };
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), ['CLOUDFLARE_', 'PLAYWRIGHT_']);
  for (const key of ['CLOUDFLARE_ACCOUNT_ID', 'CLOUDFLARE_API_TOKEN', 'PLAYWRIGHT_RENDER_URL', 'PLAYWRIGHT_RENDER_TOKEN']) {
    if (!process.env[key] && env[key]) process.env[key] = env[key];
  }
  return { plugins: [react(), localProductPreview()] };
});
