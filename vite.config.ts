import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  // Rutas relativas: funciona en GitHub Pages sea cual sea el nombre del repositorio.
  base: './',
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      manifest: {
        name: 'Dev Maze',
        short_name: 'Dev Maze',
        description: 'Una mazmorra en primera persona generada a partir de un array 2D.',
        lang: 'es',
        display: 'fullscreen',
        background_color: '#050403',
        theme_color: '#050403',
        icons: [{ src: 'icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' }],
      },
    }),
  ],
})
