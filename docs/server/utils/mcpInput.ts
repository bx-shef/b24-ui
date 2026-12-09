import { z } from 'zod'

/**
 * Схема параметров инструмента MCP, которая не пропускает лишнее (bx-shef/b24-ui#322).
 *
 * Сырой объект `{ search: z.string() }` SDK превращает в `z.object()`, а он молча отбрасывает
 * неизвестные ключи: `query` вместо `search` давал полный список вместо ошибки. Строгая схема
 * отвечает ошибкой `-32602` и перечнем допустимых параметров.
 *
 * Тип возвращается как исходный объект: `defineMcpTool` выводит из него тип аргументов
 * обработчика, а во время работы SDK 1.32 принимает и готовую схему zod.
 */
export function strictInput<T extends z.ZodRawShape>(shape: T): T {
  const allowed = Object.keys(shape)
  return z.strictObject(shape, {
    error: (issue) => {
      if (issue.code !== 'unrecognized_keys') return undefined
      const unknown = issue.keys.map(key => JSON.stringify(String(key).slice(0, 40))).join(', ')
      return `Unknown parameter ${unknown}. Allowed parameters: ${allowed.length ? allowed.join(', ') : 'none'}.`
    }
  }) as unknown as T
}

/** Сырой объект параметров для инструмента, где схема могла стать строгой (`strictInput`). */
export function inputObject(schema: unknown): z.ZodType {
  return schema instanceof z.ZodType ? schema : z.object(schema as z.ZodRawShape)
}
