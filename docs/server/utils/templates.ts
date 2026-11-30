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

/** Короткая строка каталога для промпта: id, заголовок, фреймворк, описание, ссылки. */
export function templateSummary(item: TemplateRecord) {
  const links = [...(item.links as { label?: string, to?: string }[] ?? []), ...(item.open_links as { label?: string, to?: string }[] ?? [])]
    .filter(link => typeof link?.to === 'string')
    .map(link => ({ label: link.label, to: link.to }))
  return {
    ...(item.id ? { id: item.id } : {}),
    title: item.title,
    framework: item.framework,
    description: item.description,
    ...(item.repository ? { repository: item.repository } : {}),
    links
  }
}
