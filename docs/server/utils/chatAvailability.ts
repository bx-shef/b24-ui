import type { H3Event } from 'h3'
import { visionConfig } from './playAssistant'
import { resolveChatConfig, resolvePlayConfig } from './chatConfig'

/**
 * Чат сайта включён, только если на сервере задан ключ DeepSeek (`NUXT_DEEPSEEK_API_KEY`).
 * Ключ читается в рантайме из приватного `runtimeConfig`, поэтому его можно задать при запуске контейнера;
 * клиенту он не отдаётся — страницы узнают о доступности чата через `GET /api/ai/status`.
 */
export function chatConfig(event: H3Event) {
  return resolveChatConfig(useRuntimeConfig(event))
}

export function playVisionConfig(event: H3Event) {
  return visionConfig(useRuntimeConfig(event))
}

export function playEnabled(event: H3Event) {
  return String(useRuntimeConfig(event).playAiEnabled) === 'true'
}

export function playFeedbackEnabled(event: H3Event) {
  return String(useRuntimeConfig(event).playAgentFeedbackEnabled) === 'true'
}

export function playSkills(event: H3Event) {
  return useRuntimeConfig(event).playSkills
}

export function playChatConfig(event: H3Event) {
  return resolvePlayConfig(useRuntimeConfig(event))
}
