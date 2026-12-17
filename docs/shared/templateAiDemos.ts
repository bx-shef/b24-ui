export const TEMPLATE_AI_ENDPOINTS = {
  'chat': { url: 'https://chat.templates.bx-shef.by/api/model', flag: 'configured' },
  'chat-vue': { url: 'https://chat-vue.templates.bx-shef.by/api/provider', flag: 'configured' },
  'editor': { url: 'https://editor.templates.bx-shef.by/api/provider', flag: 'enabled' }
} as const

export type TemplateAiDemoId = keyof typeof TEMPLATE_AI_ENDPOINTS
export type TemplateAiStatus = Record<TemplateAiDemoId, boolean | null>

export function isTemplateAiDemoId(id: string | undefined): id is TemplateAiDemoId {
  return id !== undefined && Object.hasOwn(TEMPLATE_AI_ENDPOINTS, id)
}
