import { describe, it, expect } from 'vitest'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import {
  FEEDBACK_GOAL,
  MCP_PAGE,
  feedbackPage,
  feedbackProps,
  isFeedbackValue,
  searchEmptyAction
} from '../../docs/shared/usability'

const read = (file: string) => readFileSync(resolve(__dirname, '../..', file), 'utf8')

describe('отзыв под статьёй', () => {
  it('цель Метрики называется «Page Feedback»', () => {
    expect(FEEDBACK_GOAL).toBe('Page Feedback')
  })

  it('принимает только yes и no', () => {
    expect(isFeedbackValue('yes')).toBe(true)
    expect(isFeedbackValue('no')).toBe(true)
    expect(isFeedbackValue('maybe')).toBe(false)
    expect(isFeedbackValue(undefined)).toBe(false)
  })

  it('путь страницы — без запроса и якоря, с косой чертой', () => {
    expect(feedbackPage('/docs/components/button/?q=секрет#usage')).toBe('/docs/components/button/')
    expect(feedbackPage('docs/a/')).toBe('/docs/a/')
    expect(feedbackPage('/'.padEnd(500, 'a'))).toHaveLength(200)
  })

  it('параметры цели — только страница и ответ', () => {
    expect(feedbackProps('/docs/x/?a=1', 'no')).toEqual({ page: '/docs/x/', value: 'no' })
  })
})

describe('пустой поиск', () => {
  it('чат включён — «Спросить AI», иначе страница MCP', () => {
    expect(searchEmptyAction(true)).toBe('chat')
    expect(searchEmptyAction(false)).toBe('mcp')
  })

  it('страница MCP существует в контенте', () => {
    // /docs/getting-started/ai/mcp/ -> docs/content/docs/<NN.>getting-started/<NN.>ai/<NN.>mcp.md без числовых префиксов
    const parts = MCP_PAGE.split('/').filter(Boolean)
    const strip = (name: string) => name.replace(/\.md$/, '').replace(/^\d+\./, '')
    let dir = resolve(__dirname, '../../docs/content')
    for (const [i, part] of parts.entries()) {
      const last = i === parts.length - 1
      const entry = readdirSync(dir, { withFileTypes: true })
        .find(e => (last ? e.isFile() && e.name.endsWith('.md') : e.isDirectory()) && strip(e.name) === part)
      expect(entry, `нет «${part}» в ${dir}`).toBeDefined()
      dir = resolve(dir, entry!.name)
    }
    expect(existsSync(dir)).toBe(true)
  })
})

describe('подключение в интерфейсе', () => {
  it('отзыв, поиск и 404 используют общую логику', () => {
    expect(read('docs/app/components/PageFeedback.vue')).toContain('feedbackProps')
    expect(read('docs/app/components/search/Search.vue')).toContain('searchEmptyAction')
    expect(read('docs/app/error.vue')).toContain('NOT_FOUND_LINKS')
  })

  it('⌘I подключён в app.vue и error.vue через общий composable', () => {
    expect(read('docs/app/app.vue')).toContain('useChatShortcut()')
    expect(read('docs/app/error.vue')).toContain('useChatShortcut()')
    expect(read('docs/app/composables/useChatShortcut.ts')).toContain('meta_i')
  })

  it('«Перейти к содержанию» первой в DOM и ведёт на main', () => {
    const app = read('docs/app/app.vue')
    expect(app.indexOf('SkipLink')).toBeGreaterThan(-1)
    expect(app.indexOf('SkipLink')).toBeLessThan(app.indexOf('<Header'))
    expect(read('docs/app/components/SkipLink.vue')).toContain('#main-content')
  })
})
