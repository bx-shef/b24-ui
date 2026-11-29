/**
 * Шаги цикла чата (bx-shef/b24-ui#116): на сложном вопросе модель тратила все шаги на инструменты
 * и отвечала фразой «Сейчас проверю…». Последний шаг — всегда без инструментов, значит, с текстом.
 */
export const CHAT_TOOL_STEPS = 6
export const CHAT_MAX_STEPS = CHAT_TOOL_STEPS + 1

/** `prepareStep` агента: с шага `CHAT_TOOL_STEPS` (счёт с нуля) инструменты запрещены. */
export function prepareChatStep({ stepNumber }: { stepNumber: number }) {
  return stepNumber >= CHAT_TOOL_STEPS ? { toolChoice: 'none' as const } : undefined
}
