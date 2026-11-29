export default defineNuxtConfig({
  modules: ['@bxshefby/b24ui-nuxt'],
  app: {
    head: {
      title: 'Starter · Nuxt · Bitrix24 UI',
      meta: [
        { name: 'description', content: 'Минимальный шаблон для начала работы с Bitrix24 UI.' },
        { property: 'og:title', content: 'Starter · Nuxt · Bitrix24 UI' },
        { property: 'og:description', content: 'Минимальный шаблон для начала работы с Bitrix24 UI.' },
        { property: 'og:type', content: 'website' },
        { property: 'og:locale', content: 'ru_RU' }
      ],
      htmlAttrs: { lang: 'ru' }
    }
  },
  css: ['~/main.css']
})
