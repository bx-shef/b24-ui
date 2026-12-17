import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, it, expect } from 'vitest'
import { ASK_MAX, normalizeAsk } from '../../docs/shared/chatAsk'

const read = (path: string) => readFileSync(resolve(process.cwd(), path), 'utf-8')

describe('docs chat: ?ask= (bx-shef/b24-ui#139)', () => {
  it('берёт строку, обрезает до 500 символов, без управляющих', () => {
    expect(normalizeAsk('Как использовать иконку i-bx24-outline-check-l в B24Button')).toBe('Как использовать иконку i-bx24-outline-check-l в B24Button')
    expect(normalizeAsk('  a\u0000b\u001Bc  ')).toBe('abc')
    expect(Array.from(normalizeAsk('я'.repeat(800)))).toHaveLength(ASK_MAX)
    expect(normalizeAsk('😀'.repeat(600))).toBe('😀'.repeat(500))
    expect(normalizeAsk(['первый', 'второй'])).toBe('первый')
    expect(normalizeAsk(undefined)).toBe('')
    expect(normalizeAsk(42)).toBe('')
    expect(normalizeAsk('   ')).toBe('')
  })

  it('HTML остаётся текстом — значение идёт в v-model поля, не в v-html', () => {
    expect(normalizeAsk('<img src=x onerror=alert(1)>')).toBe('<img src=x onerror=alert(1)>')
    const chat = read('docs/app/components/chat/Chat.vue')
    expect(chat).toMatch(/input\.value = value\.text\b/)
    expect(chat).not.toMatch(/v-html="[^"]*input/)
  })

  it('чат открывается с вопросом только когда включён, и вопрос не отправляется сам', () => {
    const composable = read('docs/app/composables/useChat.ts')
    expect(composable).toMatch(/if \(asked && enabled\.value\) \{\s*draft\.value = \{ text: asked \}\s*open\.value = true/)
    expect(composable).toMatch(/router\.replace\(\{ query, hash: route\.hash \}\)/)
    const draftBlock = composable.slice(composable.indexOf('if (asked && enabled.value)'), composable.indexOf('if (asked && enabled.value)') + 200)
    expect(draftBlock).not.toMatch(/ask\(/)
  })
})
