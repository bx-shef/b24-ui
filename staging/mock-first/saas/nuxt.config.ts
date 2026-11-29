export default defineNuxtConfig({
  modules: ['@bxshefby/b24ui-nuxt'],
  app: {
    head: {
      title: 'SaaS · Nuxt · Bitrix24 UI',
      meta: [
        { name: 'description', content: 'Тарифы, документация и проверка формы регистрации на локальных данных.' },
        { property: 'og:title', content: 'SaaS · Nuxt · Bitrix24 UI' },
        { property: 'og:description', content: 'Тарифы, документация и проверка формы регистрации на локальных данных.' },
        { property: 'og:type', content: 'website' },
        { property: 'og:locale', content: 'ru_RU' }
      ],
      htmlAttrs: { lang: 'ru' }
    }
  },
  css: ['~/main.css']
})
