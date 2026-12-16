import tailwindcss from '@tailwindcss/vite';
import adminLinks from './admin/legacy.json' with { type: 'json' };
import { defineConfig } from 'vite';
import { copyFileSync, mkdirSync } from 'node:fs';
import { resolve } from 'node:path';

const pages = {
  launcher: 'index.html',
  citizen: 'citizen/index.html',
  mobile: 'mobile/index.html',
  tson: 'tson/index.html',
  ministry: 'ministry/index.html',
  admin: 'admin/index.html',
  styleguide: 'design-system/styleguide.html',
};

// The admin client owns nested document routes, the other platforms remain MPAs.
function adminDocuments(server) {
  server.middlewares.use((req, _res, next) => {
    const [path] = req.url.split('?');
    if (path === '/admin' || (path.startsWith('/admin/') && (Object.hasOwn(adminLinks, path.slice(7)) || !path.includes('.')))) {
      req.url = '/admin/index.html' + req.url.slice(path.length);
    }
    next();
  });
}

function copyStableRuntimeFiles() {
  return {
    name: 'copy-stable-runtime-files',
    closeBundle() {
      const admin = resolve(import.meta.dirname, 'dist/admin');
      for (const name of Object.keys(adminLinks)) {
        if (name !== 'index.html') copyFileSync(resolve(admin, 'index.html'), resolve(admin, name));
      }
      const assetTarget = resolve(import.meta.dirname, 'dist/design-system/assets');
      mkdirSync(assetTarget, { recursive: true });
      for (const sprite of ['icons.svg', 'illustrations.svg']) {
        copyFileSync(
          resolve(import.meta.dirname, 'design-system/assets', sprite),
          resolve(assetTarget, sprite),
        );
      }

      mkdirSync(resolve(assetTarget, 'fonts'), { recursive: true });
      copyFileSync(
        resolve(import.meta.dirname, 'design-system/assets/fonts/NavJovid-OFL.txt'),
        resolve(assetTarget, 'fonts/NavJovid-OFL.txt'),
      );

      const docsTarget = resolve(import.meta.dirname, 'dist/docs');
      mkdirSync(docsTarget, { recursive: true });
      for (const file of ['demo-script.md', 'migration-map.md']) {
        copyFileSync(resolve(import.meta.dirname, 'docs', file), resolve(docsTarget, file));
      }
    },
  };
}

export default defineConfig({
  appType: 'mpa',
  resolve: { alias: { '@': resolve(import.meta.dirname, 'admin/src') } },
  plugins: [
    tailwindcss(),
    { name: 'admin-documents', configureServer: adminDocuments, configurePreviewServer: adminDocuments },
    copyStableRuntimeFiles(),
  ],
  build: {
    rollupOptions: {
      input: Object.fromEntries(
        Object.entries(pages).map(([name, file]) => [name, resolve(import.meta.dirname, file)]),
      ),
    },
  },
  server: { open: '/' },
  preview: { open: '/' },
});
