// Maintainer-controlled. Never infer ownership from a submitted author, hostname or flag.
const firstParty = [
  { id: 'ai-connect', url: 'https://aiconnect.bx-shef.by/', repository: 'https://github.com/bx-shef/aiconnect' },
  { id: 'bank-import', url: 'https://bank-import.bx-shef.by/', repository: 'https://github.com/bx-shef/client-bank-alfa-by' },
  { id: 'tools-ai-mcp', url: 'https://mcp.bx-shef.by/' }
]

interface Destinations {
  id: string
  url: string
  repository?: string
}

function owned(entry: Destinations) {
  return firstParty.some(item => item.id === entry.id && item.url === entry.url && item.repository === entry.repository)
}

export function showcaseMarkdownLinks(entry: Destinations, baseUrl: string) {
  if (!owned(entry)) return [`[Сайт и материалы проекта](${baseUrl.replace(/\/$/, '')}/showcase/${entry.id}/)`]
  return [
    `[Открыть проект](${entry.url})`,
    entry.repository && `[Исходный код](${entry.repository})`
  ]
}

export function showcaseRel(entry: Destinations) {
  return owned(entry) ? 'noopener noreferrer' : 'ugc nofollow noopener noreferrer'
}
