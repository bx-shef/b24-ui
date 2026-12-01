import type { ComputedRef, InjectionKey } from 'vue'

/**
 * What a submit from `ChatPrompt` would do right now, so `ChatPromptSubmit` submits instead of stopping or retrying:
 * `queue` during a response with a queue, `send` after an error when the prompt holds a message and has no `error`.
 * `ChatPrompt` provides it, `ChatPromptSubmit` injects it.
 */
export const chatPromptSubmitInjectionKey: InjectionKey<ComputedRef<{ queue: boolean, send: boolean }>> = Symbol('bitrix24-ui.chat-prompt-submit')
