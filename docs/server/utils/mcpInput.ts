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

/** Схема zod для инструмента, где параметры — строгая схема (`strictInput`) или сырой объект. */
export function inputObject(schema: unknown): z.ZodType {
  // Признак `_zod`, а не `instanceof`: при двух копиях zod в сборке `instanceof` ложен.
  return schema && typeof schema === 'object' && '_zod' in schema
    ? schema as z.ZodType
    : z.object((schema ?? {}) as z.ZodRawShape)
}

/**
 * Ключ кеша по именам и значениям параметров. Ключ toolkit по умолчанию — только значения
 * (`Object.values(args)`): `{ search: 'form' }` и `{ section: 'form' }` давали один ответ из кеша.
 */
export function cacheKey(args: Record<string, unknown> = {}): string {
  return Object.keys(args).sort()
    .filter(key => args[key] !== undefined)
    .map(key => `${encodeURIComponent(key)}=${encodeURIComponent(JSON.stringify(args[key]))}`)
    .join('&') || 'none'
}

/** Кеш инструмента MCP с ключом `cacheKey`. */
export function mcpCache(maxAge: string) {
  return { maxAge, getKey: cacheKey }
}
