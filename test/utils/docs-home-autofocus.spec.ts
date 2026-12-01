import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'

// У B24ChatPrompt `autofocus: true` по умолчанию (как у апстрима): фокус в поле прокручивает страницу к нему.
// Демо-поле, которое стоит не в начале страницы, должно быть без автофокуса, иначе страница открывается с середины.
const read = (file: string) => readFileSync(resolve(__dirname, '../..', file), 'utf8')

function promptTags(source: string): string[] {
  return [...source.matchAll(/<B24ChatPrompt(?![\w-])[^>]*>/g)].map(match => match[0])
}

const FILES = [
  'docs/app/components/home/HomeShowcase.vue',
  'docs/app/components/content/examples/chat/ChatPromptQueueExample.vue',
  'docs/app/components/content/examples/chat/ChatPromptFilesExample.vue',
  'docs/app/components/content/examples/chat/ChatPromptSpeechRecognitionExample.vue',
  'docs/app/components/content/examples/sidebar/SidebarChatExample.vue'
]

describe('демо-поле чата без автофокуса', () => {
  it.each(FILES)('%s: у каждого B24ChatPrompt :autofocus="false"', (file) => {
    const tags = promptTags(read(file))
    expect(tags.length).toBeGreaterThan(0)
    for (const tag of tags) {
      expect(tag).toContain(':autofocus="false"')
    }
  })

  it('разбор тега видит пропуск автофокуса', () => {
    expect(promptTags('<B24ChatPrompt v-model="a" @submit="b">')[0]).not.toContain(':autofocus="false"')
    expect(promptTags('<B24ChatPromptSubmit />')).toEqual([])
  })
})
