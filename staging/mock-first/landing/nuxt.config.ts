export default defineNuxtConfig({
  modules: ['@bxshefby/b24ui-nuxt'],
  app: {
    head: {
      htmlAttrs: { lang: 'ru' },
      title: 'Кухня по вашим размерам · Форма дерева',
      meta: [
        {
          name: 'description',
          content:
            'Как проходит заказ кухни: от заявки на замер и согласования проекта до монтажа и приёмки.'
        },
        { property: 'og:title', content: 'Кухня по вашим размерам · Форма дерева' },
        {
          property: 'og:description',
          content:
            'Как проходит заказ кухни: от заявки на замер и согласования проекта до монтажа и приёмки.'
        },
        { property: 'og:type', content: 'website' },
        { property: 'og:locale', content: 'ru_RU' },
        { property: 'og:site_name', content: 'Форма дерева' },
        { property: 'og:image', content: 'https://landing.templates.bx-shef.by/og.png' },
        { property: 'og:image:width', content: '1200' },
        { property: 'og:image:height', content: '630' },
        { property: 'og:image:alt', content: 'Кухня по вашим размерам — Столярная студия' },
        { name: 'twitter:card', content: 'summary_large_image' }
      ],
      script: [
        {
          type: 'application/ld+json',
          textContent:
            '{"@context": "https://schema.org", "@type": "WebSite", "name": "Кухня по вашим размерам · Форма дерева", "url": "https://landing.templates.bx-shef.by/", "description": "Как проходит заказ кухни: от заявки на замер и согласования проекта до монтажа и приёмки.", "inLanguage": "ru"}'
        }
      ]
    }
  },
  css: ['~/main.css']
})
