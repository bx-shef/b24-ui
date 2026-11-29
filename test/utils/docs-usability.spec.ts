import { describe, it, expect } from 'vitest'
import { readFileSync } from 'node:fs'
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

  it('страница MCP существует', () => {
    const file = `docs/content/docs/${MCP_PAGE.replace('/docs/', '').replace(/\/$/, '')}`
    expect(file).toContain('getting-started/ai/mcp')
    expect(read('docs/content/docs/1.getting-started/7.ai/1.mcp.md')).toContain('MCP')
  })
})

describe('подключение в интерфейсе', () => {
  it('отзыв, поиск и 404 используют общую логику', () => {
    expect(read('docs/app/components/PageFeedback.vue')).toContain('feedbackProps')
    expect(read('docs/app/components/search/Search.vue')).toContain('searchEmptyAction')
    expect(read('docs/app/error.vue')).toContain('NOT_FOUND_LINKS')
  })

  it('«Перейти к содержанию» первой в DOM и ведёт на main', () => {
    const app = read('docs/app/app.vue')
    expect(app.indexOf('SkipLink')).toBeGreaterThan(-1)
    expect(app.indexOf('SkipLink')).toBeLessThan(app.indexOf('<Header'))
    expect(read('docs/app/components/SkipLink.vue')).toContain('#main-content')
  })
})
