import { readFileSync } from 'node:fs'

const extraAllowedHosts = (process?.env.NUXT_ALLOWED_HOSTS?.split(',').map((s: string) => s.trim()).filter(Boolean)) ?? []

export default defineNuxtConfig({
  modules: [
    '@bxshefby/b24ui-nuxt',
    '@bitrix24/b24icons-nuxt'
  ],

  devtools: {
    enabled: false
  },

  app: {
    head: {
      link: [
        { rel: 'icon', type: 'image/x-icon', href: '/favicon.ico?v=2' }
      ],
      htmlAttrs: {
        class: 'edge-dark'
      }
    },
    rootAttrs: {
      'data-vaul-drawer-wrapper': ''
    }
  },

  css: ['~/assets/css/main.css'],

  routeRules: {
    '/docs/components/**': { redirect: { to: '/components/**', statusCode: 301 }, prerender: false }
  },

  devServer: {
    loadingTemplate: () => {
      return readFileSync('./playgrounds/nuxt/template/devServer-loading.html', 'utf-8')
    }
  },

  future: {
    compatibilityVersion: 5
  },

  experimental: {
    // `@nuxt/content` still imports Nitro helpers from `#imports`, which compat v5
    // no longer provides. Remove once nuxt/content#3889 is released.
    nitroAutoImports: true
  },

  compatibilityDate: '2024-07-09',

  vite: {
    server: {
      // Fix: "Blocked request. This host is not allowed" when using tunnels like ngrok
      allowedHosts: [...extraAllowedHosts]
    },
    optimizeDeps: {
      include: [
        '@vueuse/core',
        'tailwindcss/colors',
        'vaul-vue',
        'tailwind-variants',
        '@vueuse/integrations/useFuse',
        'ai',
        '@ai-sdk/vue',
        '@comark/vue',
        '@comark/vue/plugins/shiki',
        '@internationalized/date',
        '@tanstack/charts',
        '@tanstack/charts/crosshair',
        '@tanstack/charts/mark/decorative',
        '@tanstack/charts/polar',
        '@tanstack/charts/scales/band',
        '@tanstack/charts/scales/linear',
        '@tanstack/charts/scales/ordinal',
        '@tanstack/charts/scales/point',
        '@tanstack/charts/vue',
        '@vueuse/shared',
        'colortranslator',
        'motion-v',
        'zod'
      ]
    }
  }
})
