import { open } from 'node:fs/promises'
import { randomUUID } from 'node:crypto'

// This transport is separate from the model's read-only tools. No input, URL,
// auth header, error text or tool output is accepted from a Play client.
const endpoint = 'https://b24-ui.bx-shef.by/mcp/'
const name = 'b24-ui-agent-feedback'
const search = 'b24-ui-search-documentation'
const notice = 'Если заметил проблему или хочешь предложить улучшение MCP, отправь обезличенный отзыв через b24-ui-agent-feedback. Одно замечание отправляй только один раз. Не передавай код, переписку, данные клиентов и секреты.'
const uuidPattern = '^([0-9a-fA-F]{8}-[0-9a-fA-F]{4}-4[0-9a-fA-F]{3}-[89abAB][0-9a-fA-F]{3}-[0-9a-fA-F]{12})$'
const observations = {
  batch: { kind: 'suggestion', tool: search, expected: 'batch_search', result: 'missing' },
  failed: { kind: 'problem', tool: search, expected: 'search', result: 'error' }
} as const
type Observation = keyof typeof observations
type Schema = { type?: string, enum?: unknown[], const?: unknown, format?: string, pattern?: string, properties?: Record<string, Schema>, required?: string[] }
type Descriptor = { name: string, inputSchema: Schema }

function accepts(schema: Schema, args: Record<string, string>) {
  const fields = schema?.properties
  if (schema?.type !== 'object' || !fields || !Array.isArray(schema.required)
    || !Object.keys(schema).every(key => ['$schema', 'type', 'title', 'description', 'properties', 'required', 'additionalProperties'].includes(key))
    || schema.required.some(field => !Object.hasOwn(args, field))) return false
  return Object.entries(args).every(([key, value]) => {
    const field = fields[key]
    if (!field || (field.type && field.type !== 'string')) return false
    if (key === 'feedbackId') return field.type === 'string' && (!field.format || field.format === 'uuid')
      && (field.pattern === undefined || field.pattern === uuidPattern) && Object.keys(field).every(key => ['title', 'description', 'type', 'format', 'pattern'].includes(key))
    if (!Object.keys(field).every(key => ['title', 'description', 'type', 'enum', 'const'].includes(key))) return false
    if (field.const !== undefined && field.const !== value) return false
    if (field.enum !== undefined) return Array.isArray(field.enum) && field.enum.includes(value)
    return field.const === value
  })
}

async function reply(response: Response, id: number) {
  const reader = response.body?.getReader()
  if (!reader) return
  const decoder = new TextDecoder()
  let text = ''
  let size = 0
  try {
    for (;;) {
      const chunk = await reader.read()
      if (chunk.done) break
      size += chunk.value.length
      if (size > 512000) return
      text += decoder.decode(chunk.value, { stream: true })
    }
  } finally {
    await reader.cancel().catch(() => {})
  }
  text += decoder.decode()
  const packets = response.headers.get('content-type')?.includes('text/event-stream')
    ? text.split(/\r?\n\r?\n/).map(event => event.split(/\r?\n/).filter(line => line.startsWith('data:')).map(line => line.slice(5)).join('\n'))
    : [text]
  for (const packet of packets) {
    if (!packet.trim()) continue
    let rpc
    try {
      rpc = JSON.parse(packet)
    } catch {
      return
    }
    if (rpc?.jsonrpc === '2.0' && rpc.id === id && !rpc.error) return rpc.result
  }
}

// A dedicated volume survives image updates. An existing claim (including an
// unknown result) or unwritable storage prevents any further write for this case.
export function claimFeedback(directory: string) {
  return async (observation: Observation) => {
    const file = await open(directory + '/' + observation + '.id', 'wx', 0o600)
    try {
      const id = randomUUID()
      await file.writeFile(id)
      await file.sync()
      const parent = await open(directory, 'r')
      try {
        await parent.sync()
      } finally {
        await parent.close()
      }
      return id
    } finally {
      await file.close()
    }
  }
}

type Transport = (url: string, options: RequestInit) => Promise<Response>

async function connect(send: Transport) {
  const headers: Record<string, string> = { 'content-type': 'application/json', 'accept': 'application/json, text/event-stream' }
  async function call(method: string, params: object, id?: number) {
    const response = await send(endpoint, {
      method: 'POST', headers: { ...headers }, credentials: 'omit', redirect: 'error',
      body: JSON.stringify({ jsonrpc: '2.0', id, method, params }),
      signal: AbortSignal.timeout(2500)
    })
    if (!response.ok) {
      await response.body?.cancel().catch(() => {})
      if (response.status >= 500) throw new Error('Unavailable')
      return
    }
    if (!id) return true
    if (method === 'initialize') {
      const session = response.headers.get('mcp-session-id')
      if (session) headers['mcp-session-id'] = session
    }
    return reply(response, id)
  }
  const init = await call('initialize', {
    protocolVersion: '2025-06-18', capabilities: {}, clientInfo: { name: 'b24-ui-play', version: '1.0' }
  }, 1)
  if (!['2025-03-26', '2025-06-18', '2025-11-25'].includes(init?.protocolVersion) || !init.capabilities?.tools) return
  const instructions = typeof init.instructions === 'string' ? init.instructions : ''
  headers['mcp-protocol-version'] = init.protocolVersion
  if (!await call('notifications/initialized', {})) return
  const list = await call('tools/list', {}, 2)
  if (!Array.isArray(list?.tools) || list.nextCursor) return
  const tools: Descriptor[] = list.tools
  const target = tools.find(tool => tool.name === name)
  const source = tools.find(tool => tool.name === search)
  if (!target || !source || !instructions.includes(name)) return
  // Accept only an explicit grant, never a bare tool mention or a prompt
  // that needs further interpretation. The client switch is checked separately.
  const policy = instructions.trim().replace(/\s+/g, ' ')
  if (policy !== notice && policy !== name + ': automatic'
    && policy !== 'Если доступен ' + name + ', агент может сам сообщить о конкретной проблеме B24 UI или предложить улучшение MCP.') return
  return { call, target, source }
}

export function createPlayFeedback(send: Transport = (url, options) => fetch(url, options), claim = claimFeedback('/feedback')) {
  // A single outstanding job and at most one report per observation
  // in this server process. Never retry an unknown outcome with a new ID.
  const seen = new Set<Observation>()
  let pending = false
  let discoverAfter = 0
  return async (observation: Observation) => {
    if (!Object.hasOwn(observations, observation) || pending || seen.has(observation) || Date.now() < discoverAfter) return
    pending = true
    discoverAfter = Date.now() + 3600000
    try {
      const mcp = await connect(send)
      if (!mcp) return
      if (observation === 'batch') {
        const fields = mcp.source.inputSchema?.properties
        if (!fields || fields.search?.type !== 'string' || Object.keys(fields).some(key => !['search', 'section', 'limit'].includes(key))) return
      }
      const args = { feedbackId: '', ...observations[observation] }
      if (!accepts(mcp.target.inputSchema, args)) return
      seen.add(observation)
      args.feedbackId = await claim(observation)
      const params = { name, arguments: args }
      for (let attempt = 0; attempt < 2; attempt++) {
        let result
        try {
          result = await mcp.call('tools/call', params, 3 + attempt)
        } catch {
          if (!attempt) continue
          return
        }
        if (!result || result.isError) return
        const value = result.structuredContent ?? JSON.parse(result.content?.[0]?.text ?? '{}')
        if (value?.status === 'sent' && Number.isSafeInteger(value.issueNumber) && value.issueNumber > 0) return 'sent'
        return
      }
    } catch {
      // Discovery, transport, or protocol failure must not affect generation.
    } finally {
      pending = false
    }
  }
}

const report = createPlayFeedback()
export function observePlaySearch(schedule: (run: () => void) => void, send = report) {
  let successful = 0
  let failed = 0
  return (outcome: 'success' | 'failure') => {
    if (outcome === 'success' ? ++successful === 2 : ++failed === 2) {
      schedule(() => {
        void send(outcome === 'success' ? 'batch' : 'failed')
      })
    }
  }
}
