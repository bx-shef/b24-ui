export default defineNuxtConfig({
  modules: ['@bxshefby/b24ui-nuxt'],
  app: {
    head: {
      htmlAttrs: { lang: 'ru' },
      title: 'Диспетчерская выездного сервиса · Маршрут',
      meta: [
        {
          name: 'description',
          content:
            'Рабочее пространство сервисной компании: сравните варианты для одной бригады и сети участков.'
        },
        { property: 'og:title', content: 'Диспетчерская выездного сервиса · Маршрут' },
        {
          property: 'og:description',
          content:
            'Рабочее пространство сервисной компании: сравните варианты для одной бригады и сети участков.'
        },
        { property: 'og:type', content: 'website' },
        { property: 'og:locale', content: 'ru_RU' },
        { property: 'og:site_name', content: 'Маршрут' },
        { property: 'og:image', content: 'https://saas.templates.bx-shef.by/og.png' },
        { property: 'og:image:width', content: '1200' },
        { property: 'og:image:height', content: '630' },
        { property: 'og:image:alt', content: 'Диспетчерская выездного сервиса — Выездной сервис' },
        { name: 'twitter:card', content: 'summary_large_image' }
      ],
      script: [
        {
          type: 'application/ld+json',
          textContent:
            '{"@context": "https://schema.org", "@type": "WebSite", "name": "Диспетчерская выездного сервиса · Маршрут", "url": "https://saas.templates.bx-shef.by/", "description": "Рабочее пространство сервисной компании: сравните варианты для одной бригады и сети участков.", "inLanguage": "ru"}'
        }
      ]
    }
  },
  css: ['~/main.css']
})
