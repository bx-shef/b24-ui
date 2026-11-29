export default defineNuxtConfig({
  modules: ['@nuxt/content', '@bxshefby/b24ui-nuxt', '@nuxtjs/mcp-toolkit'],
  app: {
    head: {
      title: 'Docs · Bitrix24 UI',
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
