import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'

export default defineConfig({
  plugins: [vue()],
  build: {
    chunkSizeWarningLimit: 5500,
    rollupOptions: {
      output: {
        manualChunks: {
          spark: ['@sparkjsdev/spark'],
          three: ['three'],
          vue: ['vue'],
        },
      },
    },
  },
})
