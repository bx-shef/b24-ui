import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * bx-shef/b24-ui#303: на странице DateTimePicker гидрация расходилась с HTML. Флаг «чат включён»
 * страница получает от сервера после загрузки (`useChat`, `onNuxtReady`), а шапка тяжёлой страницы
 * гидрируется позже ответа: в HTML кнопки «Объяснить с AI» нет, в браузере она уже есть.
 */
const page = readFileSync(resolve(process.cwd(), 'docs/app/pages/docs/[...slug]/index.vue'), 'utf-8')

describe('docs: кнопка «Объяснить с AI» только в браузере (#303)', () => {
  it('кнопка с v-if="chatEnabled" лежит внутри ClientOnly', () => {
    const button = page.indexOf('label="Объяснить с AI"')
    expect(button).toBeGreaterThan(0)
    const open = page.lastIndexOf('<ClientOnly>', button)
    const close = page.indexOf('</ClientOnly>', button)
    expect(open).toBeGreaterThan(0)
    expect(close).toBeGreaterThan(button)
    // между открытием ClientOnly и кнопкой нет закрытия другого ClientOnly
    expect(page.slice(open, button)).not.toContain('</ClientOnly>')
    expect(page.slice(open, button)).toContain('v-if="chatEnabled"')
  })

  it('флаг чата уточняется в браузере — поэтому кнопка не может рисоваться на сервере', () => {
    const chat = readFileSync(resolve(process.cwd(), 'docs/app/composables/useChat.ts'), 'utf-8')
    expect(chat).toMatch(/onNuxtReady\(async \(\) => \{[\s\S]*?enabled\.value = Boolean\(status\?\.enabled\)/)
  })
})
