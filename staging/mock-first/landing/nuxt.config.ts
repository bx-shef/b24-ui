export default defineNuxtConfig({
  modules: ['@bxshefby/b24ui-nuxt'],
  app: {
    head: {
      title: 'Landing · Nuxt · Bitrix24 UI',
      meta: [
        { name: 'description', content: 'Страница продукта с демонстрационным действием.' },
        { property: 'og:title', content: 'Landing · Nuxt · Bitrix24 UI' },
        { property: 'og:description', content: 'Страница продукта с демонстрационным действием.' },
        { property: 'og:type', content: 'website' },
        { property: 'og:locale', content: 'ru_RU' }
      ],
      htmlAttrs: { lang: 'ru' }
    }
  },
  css: ['~/main.css']
})
