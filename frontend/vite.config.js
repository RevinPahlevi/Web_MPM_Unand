import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

/**
 * Plugin kecil untuk menyuntikkan <link rel="preload" as="image" fetchpriority="high">
 * bagi gambar Hero LCP (bgunand.webp) ke index.html hasil build produksi.
 */
function preloadHeroLcpImage() {
  return {
    name: 'preload-hero-lcp-image',
    transformIndexHtml: {
      order: 'post',
      handler(html, ctx) {
        if (!ctx?.bundle) return html;
        const heroAsset = Object.keys(ctx.bundle).find((key) =>
          /assets\/bgunand-.*\.webp$/i.test(key)
        );
        if (!heroAsset) return html;
        const preloadTag = `    <link rel="preload" as="image" href="/${heroAsset}" type="image/webp" fetchpriority="high" />\n`;
        return html.replace('</head>', `${preloadTag}  </head>`);
      },
    },
  };
}

export default defineConfig({
  plugins: [react(), preloadHeroLcpImage()],
  build: {
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules')) {
            if (
              id.includes('react-dom') ||
              id.includes('react-router') ||
              id.includes('/react/')
            ) {
              return 'react-vendor';
            }
            if (id.includes('pdfjs-dist')) {
              return 'pdf-vendor';
            }
          }
          return undefined;
        },
      },
    },
  },
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true,
      },
      '/uploads': {
        target: 'http://localhost:5000',
        changeOrigin: true,
      },
    },
  },
});
