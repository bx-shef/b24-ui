import { z } from 'zod'
import pkg from '../../../package.json' with { type: 'json' }

// Only public catalogue entries and fixed choices can reach the issue.
export const fields = {
  feedbackId: z.uuidv4().describe('Новый случайный UUID v4 для каждого отзыва. При повторе сохраните его.'),
  kind: z.enum(['problem', 'suggestion']),
  tool: z.enum([
    'b24-ui-get-component-metadata',
    'b24-ui-get-component-theme',
    'b24-ui-get-component',
    'b24-ui-get-composition-example',
    'b24-ui-get-design-pattern',
    'b24-ui-get-design-tokens',
    'b24-ui-get-documentation-page',
    'b24-ui-get-example',
    'b24-ui-get-icon',
    'b24-ui-get-interaction-contract',
    'b24-ui-get-migration-guide',
    'b24-ui-get-template',
    'b24-ui-list-examples',
    'b24-ui-list-templates',
    'b24-ui-review-interface',
    'b24-ui-search-components',
    'b24-ui-search-composables',
    'b24-ui-search-design-patterns',
    'b24-ui-search-documentation',
    'b24-ui-search-icons',
    'b24-ui-validate-component-usage'
  ]).optional(),
  component: z.string().regex(/^[A-Z][a-zA-Z0-9]{0,63}$/).optional().describe('Имя из каталога B24 UI без префикса B24, например Button'),
  expected: z.enum(['batch_search', 'filter_results', 'compare_components', 'usage_examples', 'version_support',
    'documentation', 'example', 'api', 'search', 'validation', 'guidance',
    'prevent_duplicate_click', 'keyboard_activation', 'visible_focus', 'render', 'open', 'close', 'update_value', 'submit']),
  result: z.enum(['missing', 'incomplete', 'incorrect', 'error', 'duplicate_click',
    'no_response', 'lost_focus', 'wrong_layout', 'wrong_value', 'unexpected_close', 'low_contrast']),
  code: z.enum(['NOT_FOUND', 'INVALID_INPUT', 'TIMEOUT', 'RATE_LIMIT', 'UNAVAILABLE']).optional()
}

export const feedbackSchema = z.strictObject(fields)

const expected = {
  batch_search: 'искать сразу по нескольким компонентам', filter_results: 'отфильтровать результаты',
  compare_components: 'сравнить компоненты', usage_examples: 'получить примеры использования',
  version_support: 'уточнить поддержку в версии',
  documentation: 'прочитать документацию', example: 'получить пример', api: 'уточнить API',
  search: 'найти подходящий элемент', validation: 'проверить использование', guidance: 'получить рекомендацию',
  prevent_duplicate_click: 'заблокировать повторное нажатие во время загрузки',
  keyboard_activation: 'активировать с клавиатуры', visible_focus: 'увидеть фокус',
  render: 'отобразить компонент', open: 'открыть', close: 'закрыть', update_value: 'изменить значение', submit: 'отправить форму'
}
const results = {
  missing: 'нет данных', incomplete: 'неполный ответ',
  incorrect: 'неверный ответ', error: 'ошибка',
  duplicate_click: 'сработало повторное нажатие', no_response: 'нет реакции', lost_focus: 'фокус потерян',
  wrong_layout: 'нарушена раскладка', wrong_value: 'неверное значение', unexpected_close: 'неожиданное закрытие',
  low_contrast: 'недостаточный контраст'
}

export function reportFor(input: unknown, components: string[]) {
  const parsed = feedbackSchema.safeParse(input)
  if (!parsed.success) return
  const data = parsed.data
  if (!data.tool && !data.component) return
  if (data.component && !components.includes(data.component)) return
  const subject = [data.component, data.tool].filter(Boolean).join(' / ')
  const result = results[data.result]
  const title = data.kind === 'suggestion'
    ? '[MCP] ' + subject + ' — предложение: ' + expected[data.expected]
    : '[MCP] ' + subject + ' — ' + result
  const body = [
    'Версия B24 UI ' + pkg.version,
    data.component && 'Компонент ' + data.component,
    data.tool && 'Инструмент ' + data.tool,
    'Ожидалось ' + expected[data.expected],
    'Результат — ' + result,
    data.code && 'Код ошибки ' + data.code
  ].filter(Boolean).join('\n\n')
  return { data, title, body }
}
