/**
 * Страница «Создать с AI» (/vibecoding/, bx-shef/b24-ui#193): шаблоны из коллекции `templates`
 * (ссылки — docs/shared/templates.ts, общий с MCP код) и стартовый промпт для агента. Без Nuxt-рантайма: страница только рисует, тест —
 * test/utils/docs-vibecoding.spec.ts.
 */

import { ADAPTATION_RULES, TEMPLATE_LINKS, UI_PACKAGE, templateDemoUrl, templateReadmeUrl, templateRevision, templateSourceUrl } from './templates'
import type { TemplateRecord } from './templates'
import { CLARIFYING_QUESTIONS, sourceLines, templateTask, vibecodeLines } from './templateStart'

export type VibeFramework = 'nuxt' | 'vue'

/** Каноническая страница сценария «Создать приложение с AI». */
export const VIBECODING_PATH = '/vibecoding/'

/** Адреса из действующей документации (страницы «MCP-сервер» и «Навыки» UI и SDK). */
export const AI_SOURCES = {
  uiMcp: 'https://b24-ui.bx-shef.by/mcp/',
  sdkMcp: 'https://b24-js-sdk.bx-shef.by/mcp/',
  icons: 'https://b24-icons.bx-shef.by/',
  sdk: 'https://b24-js-sdk.bx-shef.by/',
  /** Установка без шаблона — страницы «Установка» документации */
  installNuxt: 'https://b24-ui.bx-shef.by/docs/getting-started/installation/nuxt/',
  installVue: 'https://b24-ui.bx-shef.by/docs/getting-started/installation/vue/'
} as const

/** Команда навыка — та же, что на страницах «Навыки» и «Создать с AI». */
export const SKILL_INSTALL = 'npx skills add bx-shef/b24-ui --agent claude-code'

/** Запись коллекции `templates` (docs/content/templates.yml) — только то, что нужно странице. */
export interface TemplateItem extends TemplateRecord {
  title: string
  description: string
  framework: VibeFramework
}

export interface VibeTemplate {
  id: string
  title: string
  description: string
  framework: VibeFramework
  /** Исходники на ревизии демо (`/tree/<revision>`), без ревизии — корень репозитория */
  repo?: string
  readme?: string
  revision?: string
  preview?: string
  /** Запись каталога: из неё задачу строит общий генератор «Начать с шаблона» (#254) */
  record?: TemplateRecord
}

const FRAMEWORK_NAME: Record<VibeFramework, string> = {
  nuxt: 'Nuxt',
  vue: 'Vue 3 (Vite)'
}

/**
 * Шаблоны каталога в виде для выбора. Ссылки строит docs/shared/templates.ts — тот же код, что у MCP:
 * исходники и README — на ревизии демо, демо — первая ссылка шаблона не на GitHub.
 */
export function vibeTemplates(items: readonly TemplateItem[] | undefined): VibeTemplate[] {
  return (items ?? []).map(item => ({
    id: item.id ?? `${item.framework}-${item.title.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
    title: item.title,
    description: item.description,
    framework: item.framework,
    repo: templateSourceUrl(item),
    readme: templateReadmeUrl(item),
    revision: templateRevision(item),
    preview: templateDemoUrl(item),
    record: item
  }))
}

/**
 * Стартовый промпт для агента. Только публичные адреса и плейсхолдеры:
 * ни ключей, ни вебхуков на странице нет — секреты агент кладёт в `.env`.
 * Правила адаптации — общие с MCP (`ADAPTATION_RULES`): шаблон берётся целиком,
 * тестовые данные — приём, а не обязательный этап (решение владельца 02.12.2026).
 */
export function buildStartPrompt(framework: VibeFramework, template?: VibeTemplate | null): string {
  // С шаблоном — та же задача, что у кнопки «Начать с шаблона» и MCP-промпта (#254)
  if (template?.record) return templateTask(template.record)

  const lines = [
    `Создай приложение для Битрикс24 на ${FRAMEWORK_NAME[framework]} и Bitrix24 UI (пакет ${UI_PACKAGE}).`
  ]

  if (template) {
    lines.push(`Основа — шаблон «${template.title}» (${FRAMEWORK_NAME[template.framework]}, id ${template.id})${template.repo ? `: ${template.repo}` : ''}.`)
    if (template.revision) {
      lines.push(`Исходники — на ревизии, из которой собрано демо${template.preview ? ` ${template.preview}` : ''}${template.readme ? `; запуск — по README: ${template.readme}` : ''}.`)
    }
  } else {
    const install = framework === 'vue' ? AI_SOURCES.installVue : AI_SOURCES.installNuxt
    lines.push(`Шаблон подбери в каталоге: инструмент MCP b24-ui-list-templates (для людей — ${TEMPLATE_LINKS.catalog}). Если ни один не подходит, скажи об этом и создай проект с нуля по странице установки ${install}; первые четыре правила ниже тогда — про шаблон, который ты не берёшь.`)
  }

  lines.push(
    '',
    'Задача: <опишите, что должно делать приложение и где оно открывается в портале>.',
    '',
    'Порядок работы:',
    ...ADAPTATION_RULES.map((rule, index) => `${index + 1}. ${rule}`)
  )
  const next = ADAPTATION_RULES.length + 1
  lines.push(
    `${next}. Компоненты, примеры и шаблоны бери из MCP-сервера Bitrix24 UI ${AI_SOURCES.uiMcp} и навыка b24-ui-nuxt (установка: ${SKILL_INSTALL}). Инструменты сервера: b24-ui-search-components, b24-ui-get-component (параметр componentName), b24-ui-list-examples, b24-ui-get-example; имена b24-ui-find-component-for-usecase и b24-ui-setup-project-with-template — промпты, а не инструменты. Иконки — коллекция bx24 (i-bx24-…), каталог ${AI_SOURCES.icons}.`,
    `${next + 1}. Для каждого элемента интерфейса (поле даты, выбор из списка, таблица, загрузка файла, уведомление) сначала найди готовый компонент через b24-ui-search-components и бери его; свой — только если подходящего нет, и скажи об этом.`,
    `${next + 2}. Данные портала: методы REST проверяй в документации SDK (MCP-сервер ${AI_SOURCES.sdkMcp}), не называй по памяти. Пакет @bxshefby/b24jssdk добавляй, только если он нужен для конкретной операции сценария.`,
    `${next + 3}. Во встройке портала — B24Frame. B24Hook — только на сервере: адрес вебхука содержит секрет.`,
    `${next + 4}. Вебхук и ключи — только в переменных окружения (.env), не в коде и не в репозитории; .env — в .gitignore.`,
    `${next + 5}. Если инструмент не нашёл компонент, пропс или метод — скажи об этом, не придумывай.`
  )
  lines.push(
    '',
    'Сначала задай мне вопросы и дождись ответов (если работаешь без человека — прими разумные допущения и перечисли их в отчёте):',
    ...CLARIFYING_QUESTIONS.map((question, index) => `${index + 1}. ${question}`),
    '',
    'Источники BX-SHEF и Битрикс24:',
    ...sourceLines(),
    '',
    'Если приложение запускается в Битрикс24 Вайбкод:',
    ...vibecodeLines()
  )

  return lines.join('\n')
}
