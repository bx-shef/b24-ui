/**
 * Имена разделов страниц компонентов. В исходниках заголовок — `## Тема {#theme}`, а маршрут `/raw/…md`
 * якорь `{#theme}` не отдаёт: остаётся «## Тема». Агент просит раздел по-английски (`theme`), поэтому
 * имя сверяется и с русским заголовком (bx-shef/b24-ui#322).
 */
export const SECTION_TITLES: Record<string, string[]> = {
  usage: ['использование'],
  examples: ['примеры'],
  api: ['api'],
  theme: ['тема'],
  changelog: ['история изменений'],
  accessibility: ['доступность']
}

/** Заголовок h2 без кода и значков версии: «Доступность `2.14+`» → «доступность». */
function normalizeHeading(text: string): string {
  return text
    .replace(/\{#[\w-]+\}\s*$/, '')
    .replace(/:badge\{[^}]*\}/g, '')
    .replace(/`[^`]*`/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase()
}

/** Запрошенный раздел совпадает с заголовком: по самому заголовку, по английскому имени или по якорю. */
function matches(heading: string, requested: string): boolean {
  const want = requested.toLowerCase().trim()
  return heading === want || (Object.hasOwn(SECTION_TITLES, want) && SECTION_TITLES[want]!.includes(heading))
}

/** Какие из запрошенных разделов есть в markdown. */
export function foundSections(markdown: string, sectionTitles: string[]): string[] {
  const headings = markdown.split('\n').filter(line => line.startsWith('## ')).map(line => normalizeHeading(line.slice(3)))
  return sectionTitles.filter(requested => headings.some(heading => matches(heading, requested)))
}

/**
 * Extract specific h2 sections from markdown content.
 * Always includes the title (h1) and description blockquote.
 */
export function extractSections(markdown: string, sectionTitles: string[]): string {
  const lines = markdown.split('\n')
  const result: string[] = []
  const wanted = (heading: string) => sectionTitles.some(requested => matches(normalizeHeading(heading), requested))

  // Always include title (h1) and description (first blockquote)
  let inHeader = true
  for (const line of lines) {
    if (inHeader) {
      if (line.startsWith('## ')) {
        break
      }
      result.push(line)
      // Stop after the description blockquote
      if (line.startsWith('>') && result.length > 1) {
        result.push('')
        inHeader = false
      }
      continue
    }
    break
  }

  // Find and extract requested sections
  let currentSection: string | null = null
  let sectionContent: string[] = []

  for (const line of lines) {
    // Check for h2 heading
    if (line.startsWith('## ')) {
      // Save previous section if it was requested
      if (currentSection && wanted(currentSection)) {
        result.push(...sectionContent)
        result.push('')
      }

      // Start new section
      currentSection = line.slice(3).trim()
      sectionContent = [line]
      continue
    }

    // Add line to current section
    if (currentSection) {
      sectionContent.push(line)
    }
  }

  // Don't forget the last section
  if (currentSection && wanted(currentSection)) {
    result.push(...sectionContent)
  }

  return result.join('\n').trim()
}
