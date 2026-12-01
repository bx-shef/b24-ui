export default defineNuxtConfig({
  modules: ['@nuxt/content', '@bxshefby/b24ui-nuxt', '@nuxtjs/mcp-toolkit'],
  app: {
    head: {
      htmlAttrs: { lang: 'ru' },
      title: 'Справочник управляющего кофейней · Смена',
      meta: [
        {
          name: 'description',
          content: 'Регламенты открытия смены, приёмки поставки и передачи кассы для команды кофейни.'
        },
        { property: 'og:title', content: 'Справочник управляющего кофейней · Смена' },
        {
          property: 'og:description',
          content: 'Регламенты открытия смены, приёмки поставки и передачи кассы для команды кофейни.'
        },
        { property: 'og:type', content: 'website' },
        { property: 'og:locale', content: 'ru_RU' },
        { property: 'og:site_name', content: 'Смена' },
        { property: 'og:image', content: 'https://docs.templates.bx-shef.by/og.png' },
        { property: 'og:image:width', content: '1200' },
        { property: 'og:image:height', content: '630' },
        { property: 'og:image:alt', content: 'Справочник управляющего кофейней — Кофейня' },
        { name: 'twitter:card', content: 'summary_large_image' }
      ],
      script: [
        {
          type: 'application/ld+json',
          textContent:
            '{"@context": "https://schema.org", "@type": "WebSite", "name": "Справочник управляющего кофейней · Смена", "url": "https://docs.templates.bx-shef.by/", "description": "Регламенты открытия смены, приёмки поставки и передачи кассы для команды кофейни.", "inLanguage": "ru"}'
        }
      ]
    }
  },
  css: ['~/main.css'],
  content: {
    experimental: { sqliteConnector: 'native' }
  },
  nitro: {
    experimental: { asyncContext: true },
    serverAssets: [{ baseName: 'guide', dir: './content/guide' }]
  },
  mcp: {
    name: 'Bitrix24 UI Docs Template'
  }
})
