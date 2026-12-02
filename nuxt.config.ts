import tailwindcss from '@tailwindcss/vite'

export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: true },
  css: ['~/assets/css/main.css'],
  vite: {
    plugins: [tailwindcss()],
  },
  app: {
    head: {
      title: 'Corten — Real-time BaaS',
      htmlAttrs: { lang: 'en' },
      meta: [
        { name: 'viewport', content: 'width=device-width, initial-scale=1' },
        {
          name: 'description',
          content:
            'Auth, real-time database, push notifications and storage — one SDK, zero servers. Forged in Rust.',
        },
      ],
      link: [{ rel: 'icon', type: 'image/svg+xml', href: '/corten-icon.svg' }],
    },
  },
})
