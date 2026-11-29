export default defineNuxtConfig({
  modules: ['@bxshefby/b24ui-nuxt'],
  app: {
    head: {
      title: 'Dashboard · Bitrix24 UI',
      htmlAttrs: { lang: 'ru' }
    }
  },
  css: ['~/main.css']
})
