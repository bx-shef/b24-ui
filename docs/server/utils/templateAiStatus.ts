import { TEMPLATE_AI_ENDPOINTS } from '../../shared/templateAiDemos'
import type { TemplateAiStatus } from '../../shared/templateAiDemos'

async function readStatus({ url, flag }: typeof TEMPLATE_AI_ENDPOINTS[keyof typeof TEMPLATE_AI_ENDPOINTS]) {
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

export async function readTemplateAiStatus(): Promise<TemplateAiStatus> {
  const entries = await Promise.all(Object.entries(TEMPLATE_AI_ENDPOINTS).map(async ([id, endpoint]) => [id, await readStatus(endpoint)] as const))
  return Object.fromEntries(entries) as TemplateAiStatus
}
