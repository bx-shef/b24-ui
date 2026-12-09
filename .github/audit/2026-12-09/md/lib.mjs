// Shared helpers: polite cached GET, MCP JSON-RPC call, CSV.
import fs from 'node:fs'
import path from 'node:path'
import crypto from 'node:crypto'
import { execFile } from 'node:child_process'

export const DIR = path.dirname(new URL(import.meta.url).pathname)
export const CACHE = path.join(DIR, 'cache')
fs.mkdirSync(CACHE, { recursive: true })

export const SITES = {
  ui: { base: 'https://b24-ui.bx-shef.by', repo: '/home/user/bx-shef/b24-ui', mcpTool: 'b24-ui-get-documentation-page' },
  sdk: { base: 'https://b24-js-sdk.bx-shef.by', repo: '/home/user/bx-shef/b24-js-sdk', mcpTool: 'b24-jssdk-get-documentation-page' }
}

const key = s => crypto.createHash('sha1').update(s).digest('hex')

function curl(args) {
  return new Promise((resolve) => {
    execFile('curl', args, { maxBuffer: 64 * 1024 * 1024 }, (err, stdout) => resolve({ err, stdout }))
  })
}

/** GET with on-disk cache. Returns {status, ctype, bytes, file, redirect}. Does not follow redirects. */
export async function get(url, { refresh = false } = {}) {
  const k = key('GET ' + url)
  const body = path.join(CACHE, k + '.body')
  const meta = path.join(CACHE, k + '.json')
  if (!refresh && fs.existsSync(meta)) return JSON.parse(fs.readFileSync(meta, 'utf8'))
  let m
  for (let attempt = 0; attempt < 3; attempt++) {
    const { stdout } = await curl(['-s', '-o', body, '--max-time', '60', '-A', 'md-audit/1.0 (read-only docs audit)',
      '-w', '%{http_code}\t%{content_type}\t%{size_download}\t%{redirect_url}', url])
    const [status, ctype, bytes, redirect] = String(stdout).split('\t')
    m = { url, status: Number(status), ctype, bytes: Number(bytes), redirect: redirect || '', file: body }
    if (m.status && m.status < 500 && m.status !== 429) break
    await new Promise(r => setTimeout(r, 1500 * (attempt + 1)))
  }
  fs.writeFileSync(meta, JSON.stringify(m))
  return m
}

export function read(m) { try { return fs.readFileSync(m.file, 'utf8') } catch { return '' } }

/** MCP tools/call, cached. Returns {status, isError, text, bytes}. */
export async function mcp(base, name, args, { refresh = false } = {}) {
  const payload = JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: args } })
  const k = key('MCP ' + base + payload)
  const meta = path.join(CACHE, k + '.mcp.json')
  if (!refresh && fs.existsSync(meta)) return JSON.parse(fs.readFileSync(meta, 'utf8'))
  let out
  for (let attempt = 0; attempt < 3; attempt++) {
    const { stdout } = await curl(['-s', '--max-time', '60', '-X', 'POST', base + '/mcp',
      '-H', 'Content-Type: application/json', '-H', 'Accept: application/json, text/event-stream',
      '-A', 'md-audit/1.0 (read-only docs audit)', '-w', '\n%{http_code}', '-d', payload])
    const s = String(stdout)
    const i = s.lastIndexOf('\n')
    const status = Number(s.slice(i + 1))
    let raw = s.slice(0, i)
    // SSE framing fallback
    const dm = raw.match(/^data: (.*)$/m)
    if (dm && !raw.trim().startsWith('{')) raw = dm[1]
    let j = null
    try { j = JSON.parse(raw) } catch {}
    const text = j?.result?.content?.map(c => c.text || '').join('\n') ?? ''
    out = { status, isError: !!(j?.result?.isError || j?.error), error: j?.error?.message || '', text, bytes: Buffer.byteLength(text) }
    if (status && status < 500 && status !== 429) break
    await new Promise(r => setTimeout(r, 1500 * (attempt + 1)))
  }
  fs.writeFileSync(meta, JSON.stringify(out))
  return out
}

/** Run async fn over items with max concurrency (default 4) and a small delay. */
export async function pool(items, fn, n = 4) {
  const res = new Array(items.length)
  let i = 0
  await Promise.all(Array.from({ length: n }, async () => {
    while (i < items.length) {
      const idx = i++
      res[idx] = await fn(items[idx], idx)
    }
  }))
  return res
}

export function csv(rows, cols) {
  const esc = v => { v = v == null ? '' : String(v); return /[",\n]/.test(v) ? '"' + v.replace(/"/g, '""') + '"' : v }
  return [cols.join(','), ...rows.map(r => cols.map(c => esc(r[c])).join(','))].join('\n') + '\n'
}

/** Walk docs/content and derive site paths the Nuxt Content way (strip NN. prefixes, index → dir). */
export function contentPaths(repo) {
  const root = path.join(repo, 'docs/content')
  const out = []
  const walk = (d) => {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name)
      if (e.isDirectory()) walk(p)
      else if (/\.(md|yml)$/.test(e.name) && !e.name.startsWith('.')) {
        const rel = path.relative(root, p)
        let segs = rel.replace(/\.(md|yml)$/, '').split('/').map(s => s.replace(/^\d+\./, ''))
        if (segs[segs.length - 1] === 'index') segs.pop()
        out.push({ path: '/' + segs.join('/'), src: 'docs/content/' + rel })
      }
    }
  }
  walk(root)
  return out
}
