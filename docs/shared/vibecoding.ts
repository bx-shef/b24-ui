/**
 * Страница «Создать с AI» (/vibecoding/, bx-shef/b24-ui#193): шаблоны из коллекции `templates`
 * и стартовый промпт для агента. Без Nuxt-рантайма: страница только рисует, тест —
 * test/utils/docs-vibecoding.spec.ts.
 */

export type VibeFramework = 'nuxt' | 'vue'

/** Каноническая страница сценария «Создать приложение с AI». */
export const VIBECODING_PATH = '/vibecoding/'

/** Адреса из действующей документации (страницы «MCP-сервер» и «Навыки» UI и SDK). */
export const AI_SOURCES = {
  uiMcp: 'https://b24-ui.bx-shef.by/mcp/',
  sdkMcp: 'https://b24-js-sdk.bx-shef.by/mcp/',
  icons: 'https://b24-icons.bx-shef.by/',
  sdk: 'https://b24-js-sdk.bx-shef.by/'
} as const

interface TemplateLink {
  label: string
  to?: string
}

/** Запись коллекции `templates` (docs/content/templates.yml) — только то, что нужно странице. */
export interface TemplateItem {
  id?: string
  title: string
  description: string
  framework: VibeFramework
  /** owner/repo на GitHub (bx-shef/b24-ui-template-{id}) */
  repository?: string
  links?: TemplateLink[]
  open_links?: TemplateLink[]
}

export interface VibeTemplate {
  id: string
  title: string
  description: string
  framework: VibeFramework
  repo?: string
  preview?: string
}

const FRAMEWORK_NAME: Record<VibeFramework, string> = {
  nuxt: 'Nuxt',
  vue: 'Vue 3 (Vite)'
}

/**
 * Шаблоны каталога в виде для выбора: код — `id` записи (у прежних — фреймворк и заголовок),
 * репозиторий — `repository` (или ссылка «GitHub»), демо — первая ссылка шаблона не на GitHub.
 */
export function vibeTemplates(items: readonly TemplateItem[] | undefined): VibeTemplate[] {
  return (items ?? []).map(item => ({
    id: item.id ?? `${item.framework}-${item.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
    title: item.title,
    description: item.description,
    framework: item.framework,
    repo: item.repository
      ? `https://github.com/${item.repository}`
      : item.open_links?.find(link => link.label === 'GitHub')?.to,
    preview: item.links?.find(link => link.to && !link.to.startsWith('https://github.com/'))?.to
  }))
}

/**
 * Стартовый промпт для агента. Только публичные адреса и плейсхолдеры:
 * ни ключей, ни вебхуков на странице нет — секреты агент кладёт в `.env`.
 */
export function buildStartPrompt(framework: VibeFramework, template?: VibeTemplate | null): string {
  const lines = [
    `Создай приложение для Битрикс24 на ${FRAMEWORK_NAME[framework]} и Bitrix24 UI (пакет @bxshefby/b24ui-nuxt).`
  ]

  if (template) {
    lines.push(`Основа — шаблон «${template.title}» (${FRAMEWORK_NAME[template.framework]})${template.repo ? `: ${template.repo}` : ''}.`)
  }

  lines.push(
    '',
    'Задача: <опишите, что должно делать приложение и где оно открывается в портале>.',
    '',
    'Порядок работы:',
    '1. Клонируй репозиторий выбранного шаблона, прочитай README и AGENTS.md, выполни npm ci и запусти существующее приложение. Сохрани маршруты, хранилище, авторизацию и интеграции при изменении предметной области.',
    `2. Компоненты, примеры и шаблоны бери из MCP-сервера Bitrix24 UI ${AI_SOURCES.uiMcp} и навыка b24-ui-nuxt. Иконки — коллекция bx24 (i-bx24-…), каталог ${AI_SOURCES.icons}.`,
    `3. Если задача использует данные портала, подключи @bxshefby/b24jssdk. Методы REST проверяй в документации SDK (MCP-сервер ${AI_SOURCES.sdkMcp}), не называй по памяти.`,
    '4. Во встройке портала — B24Frame. B24Hook — только на сервере: адрес вебхука содержит секрет.',
    '5. Вебхук и ключи — только в переменных окружения (.env), не в коде и не в репозитории; .env — в .gitignore.',
    '6. Если инструмент не нашёл компонент, пропс или метод — скажи об этом, не придумывай.'
  )

  return lines.join('\n')
}
