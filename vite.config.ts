import { defineConfig } from 'vite'
import solid from 'vite-plugin-solid'

export default defineConfig({
  // GitHub Pages 部署在仓库子路径，ESA / 本地预览部署在根路径
  base: process.env.VITE_BASE ?? '/',
  plugins: [solid()],
  define: {
    __API_ORIGIN__: JSON.stringify('https://api.deepseek.com'),
  },
  server: {
    port: 8090,
  },
})