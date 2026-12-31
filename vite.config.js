import { fileURLToPath, URL } from 'node:url'

import { defineConfig } from 'vite'
import { captchaPlugin } from './scripts/captchaPlugin.js'
import vue from '@vitejs/plugin-vue'
import vueDevTools from 'vite-plugin-vue-devtools'

// https://vite.dev/config/
export default defineConfig({
  server: { proxy: { '/api': 'http://127.0.0.1:3000' } },
  preview: { proxy: { '/api': 'http://127.0.0.1:3000' } },
  optimizeDeps: {
    // 预打包按需加载的时刻表字体库，避免第一次导出时触发页面刷新。
    include: ['@pdf-lib/fontkit'],
  },
  plugins: [
    vue({ include: /\.vue$/i }),
    captchaPlugin(),
    vueDevTools(),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url))
    },
  },
})
