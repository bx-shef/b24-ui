// Keep direct previews and validation available while the covers are being replaced.
export const showcaseListed = false

export const showcaseCategories = {
  'ai': 'Искусственный интеллект',
  'developer-tools': 'Инструменты разработчика',
  'finance': 'Финансы',
  'business': 'Бизнес-процессы'
}

export const submissionGuide = 'https://github.com/bx-shef/b24-ui/blob/main/showcase/README.md'

// Nuxt infers every member of a runtime-config array as optional.
// Validation and type inference share the same build-time schema.
export type ShowcaseEntry = ReturnType<typeof import('../utils/showcase').readShowcase>[number]
