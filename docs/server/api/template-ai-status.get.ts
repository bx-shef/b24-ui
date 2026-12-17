import { readTemplateAiStatus } from '../utils/templateAiStatus'

export default defineCachedEventHandler(readTemplateAiStatus, {
  maxAge: 60,
  swr: false,
  getKey: () => 'template-ai-status'
})
