// Maintainer-controlled. Never infer ownership from a submitted author, hostname or flag.
const firstParty = [
  { id: 'ai-connect', url: 'https://aiconnect.bx-shef.by/', repository: 'https://github.com/bx-shef/aiconnect' },
  { id: 'bank-import', url: 'https://bank-import.bx-shef.by/', repository: 'https://github.com/bx-shef/client-bank-alfa-by' },
  { id: 'tools-ai-mcp', url: 'https://mcp.bx-shef.by/' }
]

export function showcaseRel(entry: { id: string, url: string, repository?: string }) {
  const owned = firstParty.some(item => item.id === entry.id && item.url === entry.url && item.repository === entry.repository)
  return owned ? 'noopener noreferrer' : 'ugc nofollow noopener noreferrer'
}
