import { TEMPLATE_AI_DEMO_IDS } from '../../shared/templates'
import type { TemplateAiDemoId, TemplateAiStatus } from '../../shared/templates'

const endpoints = {
  'chat': { url: 'https://chat.templates.bx-shef.by/api/model', flag: 'configured' },
  'chat-vue': { url: 'https://chat-vue.templates.bx-shef.by/api/provider', flag: 'configured' },
  'editor': { url: 'https://editor.templates.bx-shef.by/api/provider', flag: 'enabled' }
} as const satisfies Record<TemplateAiDemoId, { url: string, flag: 'configured' | 'enabled' }>

async function readStatus(id: TemplateAiDemoId) {
  const { url, flag } = endpoints[id]
  try {
    const response = await fetch(url, {
      headers: { accept: 'application/json' },
      redirect: 'error',
      signal: AbortSignal.timeout(2500)
    })
    if (!response.ok) return null
    const data = await response.json()
    return typeof data?.[flag] === 'boolean' ? data[flag] : null
  } catch {
    return null
  }
}

export default defineCachedEventHandler(async () => {
  const entries = await Promise.all(TEMPLATE_AI_DEMO_IDS.map(async id => [id, await readStatus(id)] as const))
  return Object.fromEntries(entries) as TemplateAiStatus
}, {
  maxAge: 60,
  swr: false,
  getKey: () => 'template-ai-status'
})
