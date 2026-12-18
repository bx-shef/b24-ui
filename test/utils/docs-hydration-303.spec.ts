import { readFileSync, readdirSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * bx-shef/b24-ui#303: на странице DateTimePicker гидрация расходилась с HTML. Флаг «чат включён»
 * сайт получает от сервера после загрузки (`useChat`, `onNuxtReady`), а шапка тяжёлой страницы
 * гидрируется позже ответа: в HTML кнопки «Объяснить с AI» нет, в браузере она уже есть.
 * То же грозит любой разметке с `v-if="chatEnabled"`, поэтому она вся — в `ClientOnly`.
 */
const appDir = resolve(process.cwd(), 'docs/app')
const files = (dir: string): string[] => readdirSync(dir, { withFileTypes: true })
  .flatMap(entry => entry.isDirectory() ? files(join(dir, entry.name)) : entry.name.endsWith('.vue') ? [join(dir, entry.name)] : [])

/** Позиции `v-if="chatEnabled"`, которые не лежат внутри `<ClientOnly>…</ClientOnly>`. */
function outsideClientOnly(source: string): number[] {
  const bad: number[] = []
  for (const match of source.matchAll(/v-if="chatEnabled"/g)) {
    const at = match.index!
    const open = source.lastIndexOf('<ClientOnly>', at)
    const closedBefore = source.lastIndexOf('</ClientOnly>', at)
    const close = source.indexOf('</ClientOnly>', at)
    if (open < 0 || closedBefore > open || close < 0) bad.push(at)
  }
  return bad
}

describe('docs: разметка по флагу чата только в браузере (#303)', () => {
  const sources = files(appDir).map(file => ({ file: file.slice(appDir.length + 1), source: readFileSync(file, 'utf-8') }))
  const withFlag = sources.filter(({ source }) => source.includes('v-if="chatEnabled"'))

  it('кнопки чата есть там, где ждём', () => {
    expect(withFlag.map(({ file }) => file).sort()).toEqual([
      'components/header/Header.vue',
      'components/home/HomeAi.vue',
      'components/home/HomeHero.vue',
      'components/home/HomePromoModal.vue',
      'pages/docs/[...slug]/index.vue',
      'pages/vibecoding.vue'
    ])
  })

  it('каждый v-if="chatEnabled" внутри ClientOnly', () => {
    for (const { file, source } of withFlag) {
      expect(outsideClientOnly(source), file).toEqual([])
    }
  })

  it('без ClientOnly проверка краснеет', () => {
    expect(outsideClientOnly('<div><B24Button v-if="chatEnabled" /></div>')).toHaveLength(1)
    expect(outsideClientOnly('<ClientOnly><a /></ClientOnly><B24Button v-if="chatEnabled" />')).toHaveLength(1)
    expect(outsideClientOnly('<ClientOnly><B24Button v-if="chatEnabled" /></ClientOnly>')).toHaveLength(0)
  })

  it('без JS на главной остаётся ссылка «Документация для AI»', () => {
    const homeAi = withFlag.find(({ file }) => file.endsWith('HomeAi.vue'))!.source
    expect(homeAi).toMatch(/<template #fallback>\s*<B24Button label="Документация для AI"/)
  })

  it('флаг чата уточняется в браузере — поэтому разметка по нему не может рисоваться на сервере', () => {
    const chat = readFileSync(resolve(process.cwd(), 'docs/app/composables/useChat.ts'), 'utf-8')
    expect(chat).toMatch(/onNuxtReady\(async \(\) => \{[\s\S]*?enabled\.value = Boolean\(status\?\.enabled\)/)
  })
})
