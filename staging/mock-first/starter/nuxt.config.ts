export default defineNuxtConfig({
  modules: ['@bxshefby/b24ui-nuxt'],
  app: {
    head: {
      htmlAttrs: { lang: 'ru' },
      title: 'Пробный урок без потерянных заявок · Классная комната',
      meta: [
        {
          name: 'description',
          content:
            'Как языковая школа ведёт ученика от первого звонка до пробного занятия и записи в группу.'
        },
        { property: 'og:title', content: 'Пробный урок без потерянных заявок · Классная комната' },
        {
          property: 'og:description',
          content:
            'Как языковая школа ведёт ученика от первого звонка до пробного занятия и записи в группу.'
        },
        { property: 'og:type', content: 'website' },
        { property: 'og:locale', content: 'ru_RU' },
        { property: 'og:site_name', content: 'Классная комната' },
        { property: 'og:image', content: 'https://starter.templates.bx-shef.by/og.png' },
        { property: 'og:image:width', content: '1200' },
        { property: 'og:image:height', content: '630' },
        { property: 'og:image:alt', content: 'Пробный урок без потерянных заявок — Школа языков' },
        { name: 'twitter:card', content: 'summary_large_image' }
      ],
      script: [
        {
          type: 'application/ld+json',
          textContent:
            '{"@context": "https://schema.org", "@type": "WebSite", "name": "Пробный урок без потерянных заявок · Классная комната", "url": "https://starter.templates.bx-shef.by/", "description": "Как языковая школа ведёт ученика от первого звонка до пробного занятия и записи в группу.", "inLanguage": "ru"}'
        }
      ]
    }
  },
  css: ['~/main.css']
})
