import { defineConfig, Plugin } from 'vite';

/**
 * Entfernt `type="module"` und `crossorigin` NACH dem Vite-HTML-Build aus der fertigen index.html,
 * damit das Bundle ohne CORS-Blockade direkt über `file://` in Samsung Tizen (.wgt)
 * und Android TV / Fire TV (`file:///android_asset/`) startet.
 */
function tizenFileProtocolPlugin(): Plugin {
  return {
    name: 'tizen-file-protocol',
    apply: 'build',
    enforce: 'post',
    transformIndexHtml: {
      order: 'post',
      handler(html) {
        return html
          .replace(/<script type="module" crossorigin/g, '<script defer')
          .replace(/<script type="module"/g, '<script defer')
          .replace(/ crossorigin/g, '');
      },
    },
  };
}

export default defineConfig({
  base: './',
  publicDir: 'public',
  plugins: [tizenFileProtocolPlugin()],
  build: {
    outDir: 'dist',
    target: 'es2019',
    assetsDir: 'assets',
    sourcemap: false,
    chunkSizeWarningLimit: 800,
    rollupOptions: {
      output: {
        format: 'iife',
        inlineDynamicImports: true,
      },
    },
  },
  server: {
    port: 3000,
    open: false,
  },
});
