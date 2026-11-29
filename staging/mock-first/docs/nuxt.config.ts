export default defineNuxtConfig({
  modules: ['@nuxt/content', '@bxshefby/b24ui-nuxt', '@nuxtjs/mcp-toolkit'],
  app: {
    head: {
      title: 'Docs · Nuxt · Bitrix24 UI',
      meta: [
        { name: 'description', content: 'Навигация и чтение документации на локальных материалах.' },
        { property: 'og:title', content: 'Docs · Nuxt · Bitrix24 UI' },
        { property: 'og:description', content: 'Навигация и чтение документации на локальных материалах.' },
        { property: 'og:type', content: 'website' },
        { property: 'og:locale', content: 'ru_RU' }
      ],
      htmlAttrs: { lang: 'ru' }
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
