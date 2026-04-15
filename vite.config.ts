import { fileURLToPath, URL } from 'node:url'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
// import vueDevTools from 'vite-plugin-vue-devtools'
import mkcert from 'vite-plugin-mkcert'

// https://vite.dev/config/
export default defineConfig({
  // base:"UMM", // only for final build
  server:{
    hmr:false
  },
  build:{
    target: "es2022"
  },
  esbuild:{
    supported:{
      "top-level-await": true
    }
  },
  optimizeDeps:{
    esbuildOptions:{
      target:"es2022"
    }
  },
  plugins: [
    vue(),
    // mkcert(),
    // vueDevTools(),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url))
    },
  },
})
