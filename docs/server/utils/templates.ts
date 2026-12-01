// Каталог шаблонов для MCP (инструменты, ресурс, промпт) — единый источник docs/content/templates.yml
// (коллекция `templates`). Логика вынесена сюда, чтобы её держали тесты без сервера.
// У форка один и тот же заголовок бывает у шаблонов Nuxt и Vue («Dashboard», «Starter»), а в каталоге
// бизнес-шаблонов (#116) у записи есть `id` («dashboard-vue»): поиск понимает и то и другое.

export interface TemplateRecord {
  id?: string
  title?: unknown
  framework?: string
  [key: string]: unknown
}

const norm = (value: unknown) => typeof value === 'string' ? value.trim().toLowerCase() : undefined

/** Шаблоны одного фреймворка (без учёта регистра); без `framework` — все. */
export function filterTemplates<T extends TemplateRecord>(items: T[], framework?: string): T[] {
  const wanted = norm(framework)
  return wanted ? items.filter(item => norm(item.framework) === wanted) : items
}

/**
 * Шаблон по `id` или заголовку (без учёта регистра). Совпадение по `id` важнее заголовка.
 * Несколько шаблонов с одним заголовком — первый по каталогу, если `framework` не уточнил.
 */
export function findTemplate<T extends TemplateRecord>(items: T[], name: string, framework?: string): T | undefined {
  const wanted = norm(name)
  if (!wanted) return undefined
  const pool = filterTemplates(items, framework)
  return pool.find(item => norm(item.id) === wanted)
    ?? pool.find(item => norm(item.title) === wanted)
}

/** Короткая строка каталога для промпта: id, заголовок, фреймворк, описание, репозиторий, README, ссылки. */
export function templateSummary(item: TemplateRecord) {
  const links = [...(item.links as { label?: string, to?: string }[] ?? []), ...(item.open_links as { label?: string, to?: string }[] ?? [])]
    .filter(link => typeof link?.to === 'string')
    .map(link => ({ label: link.label, to: link.to }))
  const repository = typeof item.repository === 'string' ? item.repository : undefined
  return {
    ...(item.id ? { id: item.id } : {}),
    title: item.title,
    framework: item.framework,
    description: item.description,
    ...(repository ? { repository, readme: `https://github.com/${repository}#readme` } : {}),
    links
  }
}

const FRAMEWORK_NAME: Record<string, string> = { nuxt: 'Nuxt', vue: 'Vue' }

/**
 * Текст промпта подбора шаблона (`b24-ui-setup-project-with-template`): задача, правила ответа
 * и опубликованный каталог. С `framework` шаблоны этого фреймворка идут первыми, остальные —
 * отдельным списком: так модель видит, что нужный шаблон есть только на другом фреймворке,
 * и говорит об этом, а не подбирает случайный.
 */
export function templatePrompt<T extends TemplateRecord>(projectType: string, items: T[], framework?: string) {
  const wanted = norm(framework)
  const fw = wanted ? (FRAMEWORK_NAME[wanted] ?? framework) : undefined
  const own = filterTemplates(items, framework).map(templateSummary)
  const other = wanted ? items.filter(item => norm(item.framework) !== wanted).map(templateSummary) : []
  const json = (value: unknown) => JSON.stringify(value, null, 2)
  return [
    `Подбери шаблон для задачи «${projectType}»${fw ? ` на ${fw}` : ''} по опубликованному каталогу Bitrix24 UI.`,
    'Укажи фреймворк, ссылку на демо, репозиторий и README. Если у шаблона несколько демо, назови то, что ближе к задаче.',
    'Если точного совпадения нет (другой сценарий или шаблон есть только на другом фреймворке), объясни, что потребуется адаптировать.',
    'Не придумывай шаблоны и ссылки: бери только из каталога ниже.',
    '',
    `Каталог шаблонов${fw ? ` на ${fw}` : ''}: ${json(own)}`,
    ...(other.length ? ['', `Шаблоны на другом фреймворке — только для пояснения, если на ${fw} подходящего нет: ${json(other)}`] : [])
  ].join('\n')
}
