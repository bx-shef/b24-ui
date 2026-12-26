import { createHash } from 'node:crypto'

export const repository = 'bx-shef/b24-ui'
const endpoint = 'https://api.github.com/repos/' + repository + '/issues'

interface Issue {
  title?: string
  user?: { id?: number }
  number?: number
  body?: string
  pull_request?: unknown
}

export function issueDigest(title: string, body: string) {
  return createHash('sha256').update(JSON.stringify([title, body])).digest('hex')
}

export async function deliver(token: string, marker: string, issue: { title: string, body: string } | { digest: string }) {
  const tag = '<!-- b24-feedback:' + marker + ' -->'
  const options: RequestInit = {
    headers: { 'Authorization': 'Bearer ' + token, 'Accept': 'application/vnd.github+json', 'Content-Type': 'application/json' },
    signal: AbortSignal.timeout(10000),
    redirect: 'error'
  }
  try {
    if ('title' in issue) {
      const response = await fetch(endpoint, {
        ...options,
        method: 'POST',
        body: JSON.stringify({ title: issue.title, body: issue.body + '\n\n' + tag })
      })
      if (response.status === 201) {
        const created: Issue = await response.json()
        if (validNumber(created.number)) return { status: 'sent', number: created.number } as const
      }
      // Only a definite refusal permits another POST. Never return a GitHub error body.
      if ([401, 403, 404, 410, 422, 429].includes(response.status)) {
        return { status: 'rejected', http: response.status } as const
      }
    } else {
      const response = await fetch(endpoint + '?state=all&sort=created&direction=desc&per_page=100', options)
      if (response.ok) {
        const issues: Issue[] = await response.json()
        const suffix = '\n\n' + tag
        const matches = issues.filter((row) => {
          const body = row.body?.replaceAll('\r\n', '\n')
          return !row.pull_request && row.title && body?.endsWith(suffix)
            && issueDigest(row.title, body.slice(0, -suffix.length)) === issue.digest
        })
        if (!matches.length) return { status: 'unknown' } as const
        const author = await fetch('https://api.github.com/user', options)
        if (!author.ok) return { status: 'unknown' } as const
        const { id } = await author.json()
        const found = matches.find(row => validNumber(id) && row.user?.id === id)
        if (found && validNumber(found.number)) return { status: 'sent', number: found.number } as const
      }
    }
  } catch {
    // The remote write might have succeeded. Never log headers or the exception.
  }
  return { status: 'unknown' } as const
}

function validNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value > 0
}
