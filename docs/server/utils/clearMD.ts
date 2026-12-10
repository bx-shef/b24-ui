/**
 * @see docs/server/utils/transformMDC.ts
 * @see docs/server/plugins/llms.ts
 * @see docs/server/routes/raw/[...slug].md.get.ts
 */

function fixBr(content: string): string {
  return content
    .replaceAll('%br%', '\n')
    .replaceAll('%br>%', '\n> ')
}

// Applies `fn` to the text outside fenced code blocks: a code sample keeps
// its own `::` lines (an MDC block closes with one) and its spacing.
function outsideCode(text: string, fn: (text: string) => string): string {
  let output = ''
  let cursor = 0
  let open: { start: number, fence: string, depth: number } | undefined
  let offset = 0
  for (const line of text.split(/(?<=\n)/)) {
    const start = offset
    offset += line.length
    const prefix = /^(?: {0,3}>[ \t]?)+/.exec(line)?.[0] || ''
    const depth = prefix.split('>').length - 1
    if (open && depth < open.depth) {
      output += text.slice(open.start, start)
      open = undefined
      cursor = start
    }
    const match = /^ {0,3}(`{3,}|~{3,})([^\r\n]*)/.exec(line.slice(prefix.length))
    if (!match) continue
    const fence = match[1]!
    const rest = match[2]!
    if (!open) {
      if (fence[0] === '`' && rest.includes('`')) continue
      output += fn(text.slice(cursor, start))
      open = { start, fence, depth }
    } else if (depth === open.depth && fence[0] === open.fence[0] && fence.length >= open.fence.length && !rest.trim()) {
      cursor = offset
      output += text.slice(open.start, cursor)
      open = undefined
    }
  }
  return output + (open ? text.slice(open.start) : fn(text.slice(cursor)))
}

function cleanSpaces(text: string): string {
  return text.replace(/ {2,}/g, ' ')
}

function clearTags(content: string): string {
  return content
    .replace(/<card-group[^>]*>/g, '').replace(/<\/card-group>/g, '')
    .replace(/<accordion[^>]*>/g, '').replace(/<\/accordion>/g, '')
    .replace(/<steps[^>]*>/g, '').replace(/<\/steps>/g, '')
    .replace(/<code-group[^>]*>/g, '').replace(/<\/code-group>/g, '')
    .replace(/<collapsible[^>]*>/g, '').replace(/<\/collapsible>/g, '')
    .replace(/<field-group[^>]*>/g, '').replace(/<\/field-group>/g, '')

    .replace(/:{2,}card-group[^}]*\}/g, '')
    .replace(/:{2,}accordion/g, '')
    .replace(/:{2,}steps[^}]*\}/g, '')
    .replace(/:{2,}code-group[^}]*\}/g, '')
    .replace(/:{2,}collapsible/g, '')
    .replace(/:{2,}field-group/g, '')

    .replace(/:{2,}\n/g, '')
}

function clearNewLine(content: string): string {
  return content
    .replace(/> \n/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .replace(/\| -{4,} /g, '| --- ')
}

function clearLangTsType(content: string): string {
  return content.replace(/\{[^}]*?lang="ts-type"[^}]*\}/g, '').trim()
}

function convertHtmlTablesToMarkdown(input: string): string {
  return input.replace(/<table>[\s\S]*?<\/table>/g, (tableHtml: string) => {
    const cleanHtml = tableHtml
      .replace(/\n/g, ' ')
      .replace(/\s{2,}/g, ' ')
      .trim()

    const rowRegex = /<tr[^>]*>([\s\S]*?)<\/tr>/g
    const rows: string[] = []
    let rowMatch: RegExpExecArray | null

    while ((rowMatch = rowRegex.exec(cleanHtml ?? '')) !== null) {
      rows.push(rowMatch[1] ?? '')
    }

    if (rows.length === 0) return tableHtml

    const markdownRows: string[] = []

    for (let i = 0; i < rows.length; i++) {
      const cells: string[] = []
      const cellRegex = /<(?:th|td)[^>]*>([\s\S]*?)<\/(?:th|td)>/g
      let cellMatch: RegExpExecArray | null

      cellRegex.lastIndex = 0
      while ((cellMatch = cellRegex.exec(rows[i] ?? '')) !== null) {
        let cellContent = cellMatch[1] ?? ''

        cellContent = extractTextFromHtml(cellContent || '')
        cells.push(cellContent.trim())
      }

      if (cells.length > 0) {
        markdownRows.push(`| ${cells.join(' | ')} |`)

        if (i === 0) {
          const separator = cells.map(() => '---').join(' | ')
          markdownRows.push(`| ${separator} |`)
        }
      }
    }

    return markdownRows.join('\n')
  })
}

function extractTextFromHtml(html: string): string {
  html = html.replace(/<code[^>]*>([\s\S]*?)<\/code>/g, (match, content) => {
    return '`' + content.trim().replace(/\s+/g, '') + '`'
  })

  html = html.replace(/<strong[^>]*>([\s\S]*?)<\/strong>/g, (match, content) => {
    return '**' + content.trim().replace(/\s+/g, ' ') + '**'
  })

  // One pass can leave a tag behind: removing the inner `<b>` of `<scr<b>ipt>` joins the rest
  // into a new `<script>`. Repeat until the string stops changing (CodeQL
  // js/incomplete-multi-character-sanitization).
  let previous: string
  do {
    previous = html
    html = html.replace(/<[^>]+>/g, '')
  } while (html !== previous)

  html = html
    .replace(/\s+/g, ' ')
    .trim()

  html = html
    .replace(/\*\*\s*`/g, '**`')
    .replace(/`\s*\*\*/g, '`**')
    .replace(/\*\*(\S+)\*\*/g, '**$1**')
    .replace(/`(\S+)`/g, '`$1`')

  return html.trim()
}

export function clearMD(content: string): string {
  let result = content

  result = fixBr(result)
  result = clearLangTsType(result)
  result = outsideCode(result, (text) => {
    const tables = convertHtmlTablesToMarkdown(text)
    return cleanSpaces(clearNewLine(clearTags(tables)))
  })

  return result
}
