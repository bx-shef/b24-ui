import { maxDocumentBytes, readDocument } from './projectDocument'

const invalid = 'Укажите ссылку GitHub на play-project.json. На странице файла нажмите Y, чтобы закрепить полный SHA.'
const unavailable = 'Не удалось получить публичный проект. Скачайте play-project.json и откройте через «Файлы проекта» на /play/?files=1.'

export function gitProject(input: string) {
  const parts = input.split('/')
  const path = input.startsWith('#github/')
    ? parts.slice(1)
    : input.startsWith('https://github.com/') && parts[5] === 'blob'
      ? [...parts.slice(3, 5), ...parts.slice(6)]
      : []
  const [owner, repo, sha, ...tail] = path
  if (input.length > 1024 || !owner || !repo || !sha || !/^[a-z0-9][a-z0-9-]{0,38}$/i.test(owner)
    || !/^[\w.-]{1,100}$/.test(repo) || !/^[a-f0-9]{40}$/i.test(sha)
    || tail.at(-1) !== 'play-project.json' || tail.length > 16
    || path.some(name => !/^[\w.-]{1,128}$/.test(name) || name === '.' || name === '..')) throw new Error(invalid)
  const slug = path.join('/')
  return {
    hash: '#github/' + slug,
    file: 'https://github.com/' + owner + '/' + repo + '/blob/' + sha + '/' + tail.join('/'),
    raw: 'https://raw.githubusercontent.com/' + slug
  }
}

export async function loadGitProject(input: string, signal: AbortSignal) {
  const { raw } = gitProject(input)
  const abort = new AbortController()
  const stop = AbortSignal.any([signal, abort.signal, AbortSignal.timeout(12000)])
  try {
    const response = await fetch(raw, {
      mode: 'cors', credentials: 'omit', redirect: 'error', referrerPolicy: 'no-referrer', cache: 'no-store', signal: stop
    })
    if (!response.ok || response.redirected || response.status !== 200 || !response.body
      || Number(response.headers.get('content-length')) > maxDocumentBytes) throw new Error(unavailable)
    const reader = response.body.getReader()
    const bytes = new Uint8Array(maxDocumentBytes)
    let offset = 0
    while (true) {
      const { done, value } = await reader.read()
      stop.throwIfAborted()
      if (done) return readDocument(bytes.subarray(0, offset))
      if (offset + value.length > bytes.length) {
        void reader.cancel().catch(() => {})
        throw new Error(unavailable)
      }
      bytes.set(value, offset)
      offset += value.length
    }
  } catch {
    throw new Error(unavailable)
  } finally {
    abort.abort()
  }
}
