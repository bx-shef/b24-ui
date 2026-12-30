import { withoutTrailingSlash } from 'ufo'

/**
 * Разделы llms.txt (bx-shef/b24-ui#302). Ссылки на страницы документации ведут на их Markdown (`/raw/…md`);
 * остальное — как есть: адрес MCP и страницы сайта вне `/docs/` Markdown-копии не имеют, и `/raw/mcp.md`
 * отдавал заглушку «Page Not Found».
 */
export interface LlmsLink { title: string, description?: string, href: string }
export interface LlmsSection { title: string, description?: string, links: LlmsLink[] }

export const SITE_SECTION_TITLE = 'Шаблоны и создание приложения с AI'

/** Ссылка на страницу документации → её Markdown; всё остальное — без изменений. */
export function rawDocLink(href: string, site: string): string {
  // Вводная страница раздела — без слэша (`/docs/components` из `0.index.md`), её тоже в Markdown
  const docs = `${site}/docs`
  if (href !== docs && !href.startsWith(`${docs}/`)) return href
  return `${withoutTrailingSlash(`${site}/raw${href.slice(site.length)}`)}.md`
}

/** Каталог шаблонов и сценарий «Создать с AI»: страниц нет в коллекции docs, поэтому их нет и в разделах модуля. */
export function siteSection(site: string): LlmsSection {
  return {
    title: SITE_SECTION_TITLE,
    links: [
      { title: 'Каталог шаблонов', description: 'Готовые приложения на Bitrix24 UI (Nuxt и Vue): демо, исходники на ветке main и кнопка «Начать с шаблона» с задачей для агента.', href: `${site}/templates/` },
      { title: 'Создать с AI', description: 'Сценарий вайбкодинга: подключить MCP и навыки, выбрать шаблон и скопировать стартовый промпт для агента.', href: `${site}/vibecoding/` }
    ]
  }
}

/** Переписывает разделы на месте: ссылки документации — на Markdown, свой раздел сайта — перед «Documentation Sets». */
export function rewriteLlmsSections(sections: LlmsSection[], site: string): void {
  for (const section of sections) {
    if (section.title === 'Documentation Sets') continue
    section.links = section.links.map(link => ({ ...link, href: rawDocLink(link.href, site) }))
  }
  if (!sections.some(section => section.title === SITE_SECTION_TITLE)) sections.push(siteSection(site))

  const docSetIdx = sections.findIndex(s => s.title === 'Documentation Sets')
  if (docSetIdx !== -1) {
    const [docSet] = sections.splice(docSetIdx, 1)
    sections.push(docSet!)
  }
}

/** Заголовки, которые модули Nuxt добавляют уже при генерации llms.txt. */
export function localizeLlmsIndex(body: string): string {
  return body
    .replace(/^## MCP Server$/gm, '## Сервер MCP')
    .replace(/^## Documentation Sets$/gm, '## Полная документация')
    .replace(/^## Notes$/gm, '## Примечания')
    .replace(/^- \[MCP documentation\]\(/gm, '- [Документация MCP](')
}
