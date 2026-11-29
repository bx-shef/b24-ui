export default defineNuxtConfig({
  modules: ['@bxshefby/b24ui-nuxt'],
  app: {
    head: {
      title: 'Dashboard · Nuxt · Bitrix24 UI',
      meta: [
        { name: 'description', content: 'Шаблон дашборда с многоколоночной раскладкой для сложных интерфейсов приложений.' },
        { property: 'og:title', content: 'Dashboard · Nuxt · Bitrix24 UI' },
        { property: 'og:description', content: 'Шаблон дашборда с многоколоночной раскладкой для сложных интерфейсов приложений.' },
        { property: 'og:type', content: 'website' },
        { property: 'og:locale', content: 'ru_RU' }
      ],
      htmlAttrs: { lang: 'ru' }
    }
  },
  css: ['~/main.css']
})
