import { defineConfig } from 'vite';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const MAIN_SITE_ROOT = path.resolve(__dirname, '..');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'application/javascript; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.webmanifest': 'application/manifest+json'
};

function serveMainSiteReadOnly() {
  return {
    name: 'serve-main-site-readonly',
    configureServer(server) {
      server.middlewares.use('/live-site', (req, res, next) => {
        const rawPath = (req.url || '/').split('?')[0];
        const relPath = rawPath === '/' ? 'index.html' : rawPath.replace(/^\/+/, '');
        const resolved = path.resolve(MAIN_SITE_ROOT, relPath);
        if (!resolved.startsWith(MAIN_SITE_ROOT) || !fs.existsSync(resolved) || fs.statSync(resolved).isDirectory()) {
          return next();
        }
        const ext = path.extname(resolved).toLowerCase();
        res.setHeader('Content-Type', MIME_TYPES[ext] || 'application/octet-stream');
        fs.createReadStream(resolved).pipe(res);
      });
    }
  };
}

export default defineConfig({
  root: __dirname,
  plugins: [serveMainSiteReadOnly()],
  server: {
    port: 5179,
    strictPort: true,
    fs: {
      allow: [__dirname, MAIN_SITE_ROOT]
    }
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true
  }
});
