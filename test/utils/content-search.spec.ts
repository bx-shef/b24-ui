import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { describe, it, expect, beforeAll } from 'vitest'
import { searchPrefixes, searchTerms, stemRussian, withSearchMorphology } from '../../src/runtime/utils/content-search'
import type { MorphologySearchFn, MorphologySearchResult } from '../../src/runtime/utils/content-search'

/**
 * #271: `useSearchCollection` (from `@nuxt/content`) searches each word as a
 * prefix of the exact typed form and needs every word in one section, so
 * Russian queries of several words found little or nothing.
 *
 * The searches here run the real `queryFTS` of `@nuxt/content` over SQLite
 * FTS5 (`node:sqlite`, the same engine as the wasm build in the browser), on
 * sections copied from our docs and from b24-js-sdk's — the neighbour that
 * reported the issue. Every acceptance case is also run with the stemmer
 * switched off (`prefixes: word => [word]`) and must fail there: that is the
 * mutation that proves the cases measure the normalizer, not the fixture.
 */

type Section = Omit<MorphologySearchResult, 'snippets' | 'rank'>

const s = (id: string, title: string, level: number, content: string, titles: string[] = []): Section => ({ id, title, titles, level, content })

/** Our docs: the pages the queries aim at and the ones that compete with them. */
const UI_DOCS: Section[] = [
  s('/docs/components/button', 'Button', 1, 'Кнопка-ссылка или кнопка, выполняющая действие.'),
  s('/docs/components/button#color', 'Цвет', 3, 'Пропс color меняет цвет Button.', ['Button', 'Использование']),
  s('/docs/components/button#icon', 'Иконка', 3, 'Пропс icon показывает иконку внутри Button. Пропс use-dropdown показывает иконку справа. Подпись (пропс или слот label) необязательна, поэтому Button может быть кнопкой только с иконкой.', ['Button', 'Использование']),
  s('/docs/components/toggle-group', 'ToggleGroup', 1, 'Набор кнопок, каждую из которых можно нажать и отжать.'),
  s('/docs/components/toggle-group#size', 'Размер', 3, 'Пропс size меняет размер всех элементов.', ['ToggleGroup', 'Использование']),
  s('/docs/components/modal#close-icon', 'Иконка закрытия', 3, 'Пропс close-icon меняет иконку кнопки закрытия.', ['Modal', 'Использование']),
  s('/docs/getting-started/theme/components', 'Настройка компонентов', 1, 'Как настраивать компоненты Bitrix24 UI через API Tailwind Variants: гибкая и удобная в поддержке стилизация.'),
  s('/docs/getting-started/theme/components#customize-theme', 'Настройка темы', 2, 'Внешний вид компонентов Bitrix24 UI можно настроить несколькими способами: сразу для всех компонентов или для каждого по отдельности.', ['Настройка компонентов']),
  s('/docs/typography', 'Введение', 1, 'Готовые стили и утилиты типографики для профессионального внешнего вида. Bitrix24 UI оформляет Prose-компоненты в едином красивом стиле.'),
  s('/docs/getting-started/integrations/color-mode/nuxt', 'Цветовая схема', 1, 'Bitrix24 UI интегрирован с VueUse и позволяет легко переключаться между светлой и тёмной темой. Ищете версию для Vue?'),
  s('/docs/getting-started/integrations/color-mode/nuxt#usage', 'Использование', 2, 'Bitrix24 UI сам регистрирует композабл VueUse, поэтому дополнительная настройка не нужна.', ['Цветовая схема']),
  s('/docs/components/color-mode-button', 'ColorModeButton', 1, 'Кнопка переключения между светлой и тёмной темой.'),
  s('/docs/components/file-upload', 'FileUpload', 1, 'Компонент загрузки файлов.'),
  s('/docs/components/chat-attachment', 'ChatAttachment', 1, 'Показывает файл, прикреплённый к запросу или сообщению чата, с превью и состоянием загрузки.'),
  s('/docs/composables/define-shortcuts', 'defineShortcuts', 1, 'Композабл для назначения горячих клавиш в приложении.'),
  s('/docs/composables/extract-shortcuts', 'extractShortcuts', 1, 'Утилита для извлечения горячих клавиш из пунктов меню.'),
  s('/docs/typography/kbd', 'ProseKbd', 1, 'Горячие клавиши в правильном формате.'),
  s('/docs/getting-started/recipes/crm-deals-table', 'Таблица сделок CRM', 1, 'Сквозной пример на трёх библиотеках линейки: данные приходят через B24 JS SDK, таблица — Bitrix24 UI, иконки — B24 Icons.'),
  s('/docs/components/table', 'Table', 1, 'Адаптивная таблица данных.'),
  s('/docs/components/pricing-table', 'PricingTable', 1, 'Таблица тарифов со сравнением возможностей: таблица на широком экране, карточки на узком.'),
  s('/docs/typography/lists-and-tables', 'Списки и таблицы', 1, 'Списки и адаптивные таблицы для наглядной подачи данных.'),
  s('/docs/composables/use-toast', 'useToast', 1, 'Композабл для показа уведомлений (toast) в приложении.'),
  s('/docs/components/toast', 'Toast', 1, 'Короткое сообщение, которое сообщает пользователю информацию или результат действия.'),
  s('/docs/components/color-picker', 'ColorPicker', 1, 'Компонент выбора цвета.'),
  s('/docs/components/select-menu', 'SelectMenu', 1, 'Удобный компонент выбора с поиском.'),
  s('/docs/components/form', 'Form', 1, 'Компонент формы для валидации и обработки отправки.'),
  s('/docs/getting-started/package', 'Переход на @bxshefby/b24ui-nuxt', 1, 'Как перевести приложение с пакета @bitrix24/b24ui-nuxt на @bxshefby/b24ui-nuxt: псевдонимом без правки кода или заменой имени.'),
  s('/docs/getting-started/integrations/icons/nuxt', 'Иконки', 1, 'Иконки Bitrix24 в Bitrix24 UI — коллекция Iconify bx24: имя вида i-bx24-outline-check-l в пропсе icon и в компоненте B24Icon.')
]

/** b24-js-sdk docs: the queries of the issue (bx-shef/b24-js-sdk#231). */
const SDK_DOCS: Section[] = [
  s('/docs/actions/fetch-list', 'FetchList.make', 1, 'Возвращает AsyncGenerator, который позволяет обрабатывать данные из списочных методов REST API Битрикс24 по мере получения, не загружая весь массив в память сразу. Особенно полезно при работе с очень большими объёмами данных.'),
  s('/docs/actions/call-list', 'CallList.make', 1, 'Метод для быстрого получения всех данных из списочных методов REST API Битрикс24 с постраничной выборкой.'),
  s('/docs/actions/batch', 'Batch.make', 1, 'Метод для выполнения пакетных запросов к REST API Битрикс24: до 50 команд за один вызов API.'),
  s('/docs/examples/bulk-update-deals', 'Рецепт: массовое обновление сделок', 1, 'Перевод тысяч сделок CRM на новую стадию с помощью BatchByChunkV2: автоматическое разбиение на части, обработка частичных ошибок и одна строка прогресса.'),
  s('/docs/examples/dashboard-deals-csv', 'Рецепт: экспорт сделок в CSV', 1, 'Потоковая выгрузка всех сделок CRM, подходящих под фильтр по дате, в CSV-файл с помощью вебхука и FetchListV2.'),
  s('/docs/entry-points/pull', 'Pull (Push & Pull)', 1, 'Real-time message stream from Bitrix24 to your application — WebSocket primary, long-polling fallback. Frame-only.'),
  s('/docs/examples/pull-subscribe-frame', 'Рецепт: подписка на события Pull', 1, 'Открывает живой канал из приложения во фрейме Битрикс24 и реагирует на push-события с помощью useB24Helper и клиента Pull.'),
  s('/docs/examples/pull-subscribe-frame#goal', 'Цель', 2, 'Приложение во фрейме, которое получает обновления от Битрикс24 в реальном времени: например, счётчик на значке растёт, когда приходит новое сообщение чата.', ['Рецепт: подписка на события Pull']),
  s('/docs/entry-points/hook', 'Класс B24Hook', 1, 'Серверная точка входа для работы с REST API Битрикс24 через входящий вебхук (постоянный токен). Объект B24Hook предназначен только для использования на сервере.'),
  s('/docs/examples/webhook-handler', 'Обработчик исходящего вебхука', 1, 'Express-сервер, который принимает исходящие события Битрикс24, получает подробности через REST и распределяет их по имени события. Всегда возвращает 200.'),
  s('/docs/tools/security', 'Безопасность приложений-приёмников событий', 1, 'Два приёма защиты для любого сервера, который принимает исходящие события Битрикс24: отвечайте 200 до проверки и сравнивайте application_token за постоянное время.'),
  s('/docs/examples/telegram-bot', 'Telegram-бот для новых сделок', 1, 'Опрашивает новые сделки CRM каждые две минуты и отправляет в чат Telegram карточку в формате HTML.'),
  s('/docs/getting-started/migration/v3#cursor', 'Поведение: зацикленный курсор останавливает обход', 2, 'Каждый обход списка и хвоста останавливается, когда курсор постраничного вывода повторяется.', ['Миграция на v3'])
]

interface FtsDb {
  exec: (sql: string, params?: unknown[]) => Promise<void>
  all: (sql: string, params?: unknown[]) => Promise<unknown[]>
}
type QueryFTS = (db: FtsDb, collections: string[], query: string, opts?: unknown) => Promise<MorphologySearchResult[]>

let queryFTS: QueryFTS
// Through `require`: Vite does not know `node:sqlite` as a built-in yet and
// refuses to bundle it.
let DatabaseSync: typeof import('node:sqlite').DatabaseSync

beforeAll(async () => {
  DatabaseSync = createRequire(import.meta.url)('node:sqlite').DatabaseSync
  // `queryFTS` is internal to `@nuxt/content` (not in its `exports`), so it is
  // loaded by file: the point is to test against the code the browser runs.
  const entry = createRequire(import.meta.url).resolve('@nuxt/content')
  const file = join(dirname(entry), 'runtime/internal/search.js')
  queryFTS = (await import(/* @vite-ignore */ pathToFileURL(file).href)).queryFTS
})

/** The index `useSearchCollection` builds, filled with `sections`, and its raw `search`. */
function index(sections: Section[]): MorphologySearchFn {
  const sql = new DatabaseSync(':memory:')
  sql.exec('CREATE VIRTUAL TABLE _fts_search USING fts5(collection UNINDEXED, id UNINDEXED, title, title_normalized, titles UNINDEXED, content, level UNINDEXED)')
  const insert = sql.prepare('INSERT INTO _fts_search (collection, id, title, title_normalized, titles, content, level) VALUES (?, ?, ?, ?, ?, ?, ?)')
  for (const section of sections) {
    insert.run('docs', section.id, section.title, section.title.replace(/([a-z])([A-Z])/g, '$1 $2'), JSON.stringify(section.titles), section.content, section.level)
  }
  const db: FtsDb = {
    exec: async (query, params = []) => {
      sql.prepare(query).run(...params as never[])
    },
    all: async (query, params = []) => sql.prepare(query).all(...params as never[])
  }
  return (query, opts) => queryFTS(db, ['docs'], query, opts)
}

const OPTS = { limit: 20, snippet: { columns: ['title', 'content'] as ('title' | 'content')[], around: 20 } }

async function top(search: MorphologySearchFn, query: string, n = 3): Promise<string[]> {
  return (await search(query, OPTS)).slice(0, n).map(row => row.id)
}

const onPage = (ids: string[], pages: string[]) => ids.some(id => pages.includes(id.split('#')[0]!))

/**
 * Several Russian words → one of these pages in the first three.
 *
 * `raw`: whether the index alone already does it. `stem`: whether it takes the
 * stemmer — with prefixes left as typed, the partial matches and the page
 * context rescue the rest on a corpus this small, but not these.
 */
interface Case { query: string, pages: string[], raw: boolean, stem: boolean }
const c = (query: string, pages: string[], raw = false, stem = false): Case => ({ query, pages, raw, stem })

const UI_MULTI: Case[] = [
  c('цвета кнопок', ['/docs/components/button'], false, true),
  c('настройка темы', ['/docs/getting-started/theme/components'], true),
  c('темная тема', ['/docs/getting-started/integrations/color-mode/nuxt', '/docs/components/color-mode-button'], false, true),
  c('загрузка файлов', ['/docs/components/file-upload']),
  c('загрузить файл', ['/docs/components/file-upload']),
  c('горячих клавиш в меню', ['/docs/composables/extract-shortcuts']),
  c('таблицы сделок crm', ['/docs/getting-started/recipes/crm-deals-table']),
  c('показать уведомление', ['/docs/composables/use-toast'], false, true)
]

const SDK_MULTI: Case[] = [
  c('обход большого списка', ['/docs/actions/fetch-list', '/docs/actions/call-list', '/docs/getting-started/migration/v3']),
  c('обновить сделки', ['/docs/examples/bulk-update-deals'], false, true),
  c('получить список сделок', ['/docs/actions/call-list', '/docs/actions/fetch-list', '/docs/examples/dashboard-deals-csv']),
  c('события в реальном времени', ['/docs/examples/pull-subscribe-frame', '/docs/entry-points/pull']),
  c('вебхук на сервере', ['/docs/entry-points/hook'], true)
]

/** One word, Russian or English: the first result as the index alone gives it. */
const UI_SINGLE = ['кнопка', 'таблица', 'иконки', 'настройка', 'button', 'useToast', 'table']
const SDK_SINGLE = ['сделки', 'вебхук', 'события', 'пакет', 'batch', 'FetchList']

describe('content search: Russian queries of several words (#271)', () => {
  for (const [corpus, multi] of [['ui', UI_MULTI], ['sdk', SDK_MULTI]] as const) {
    for (const { query, pages, raw: rawFinds, stem } of multi) {
      it(`${corpus}: «${query}» finds ${pages[0]} in the first three`, async () => {
        const raw = index(corpus === 'ui' ? UI_DOCS : SDK_DOCS)
        expect(onPage(await top(withSearchMorphology(raw), query), pages)).toBe(true)
        expect(onPage(await top(raw, query), pages)).toBe(rawFinds)
      })

      if (stem) {
        it(`${corpus}: «${query}» is missed with the stemmer off`, async () => {
          const raw = index(corpus === 'ui' ? UI_DOCS : SDK_DOCS)
          expect(onPage(await top(withSearchMorphology(raw, { prefixes: word => [word] }), query), pages)).toBe(false)
        })
      }
    }
  }

  it('the issue\'s zero-result queries are no longer empty', async () => {
    const search = withSearchMorphology(index(SDK_DOCS))
    for (const query of ['обход большого списка', 'обновить сделки', 'получить список сделок']) {
      expect((await index(SDK_DOCS)(query, OPTS)).length).toBe(0)
      expect((await search(query, OPTS)).length).toBeGreaterThan(0)
    }
  })
})

describe('content search: single words and English keep their first result', () => {
  for (const [corpus, words] of [['ui', UI_SINGLE], ['sdk', SDK_SINGLE]] as const) {
    for (const word of words) {
      it(`${corpus}: «${word}»`, async () => {
        const raw = index(corpus === 'ui' ? UI_DOCS : SDK_DOCS)
        const before = await top(raw, word, 1)
        const after = await top(withSearchMorphology(raw), word, 3)
        expect(before.length).toBe(1)
        expect(after[0]).toBe(before[0])
      })
    }
  }

  it('a single Russian word the index misses is found by its stem', async () => {
    const raw = index(UI_DOCS)
    expect(await top(raw, 'уведомления')).toEqual([])
    expect(await top(withSearchMorphology(raw), 'уведомления', 1)).toEqual(['/docs/composables/use-toast'])
  })

  it('a Latin word goes to the index as typed (an English plural `s` aside)', async () => {
    const seen: string[] = []
    const search = withSearchMorphology(async (query) => {
      seen.push(query)
      return []
    })
    await search('useToast', OPTS)
    expect(seen).toEqual(['usetoast'])
    seen.length = 0
    await search('buttons', OPTS)
    expect(seen).toEqual(['button', 'buttons'])
  })

  it('an English query of two words keeps both words required', async () => {
    const raw = index(UI_DOCS)
    expect(await top(withSearchMorphology(raw), 'color picker', 1)).toEqual(await top(raw, 'color picker', 1))
  })
})

describe('content search: results', () => {
  it('highlights every form of the query words in title and text', async () => {
    const [first] = await withSearchMorphology(index(UI_DOCS))('цвета кнопок', OPTS)
    expect(first!.id).toBe('/docs/components/button#color')
    expect(first!.snippets?.title).toBe('<mark>Цвет</mark>')
    expect(first!.snippets?.content).toContain('<mark>цвет</mark>')
  })

  it('cuts a long text around the hits', async () => {
    const long = `${'слово '.repeat(50)}нужная кнопка здесь ${'слово '.repeat(50)}`
    const [row] = await withSearchMorphology(index([s('/a', 'A', 1, long)]))('кнопки', { snippet: { columns: ['content'], around: 6 } })
    expect(row!.snippets?.content).toMatch(/^\.\.\..*<mark>кнопка<\/mark>.*\.\.\.$/)
    expect(row!.snippets?.content!.split(/\s+/).length).toBeLessThanOrEqual(8)
  })

  it('returns no snippets when none were asked for', async () => {
    const [row] = await withSearchMorphology(index(UI_DOCS))('кнопка', { limit: 1 })
    expect(row!.snippets).toBeUndefined()
  })

  it('keeps the limit', async () => {
    expect((await withSearchMorphology(index(UI_DOCS))('компонент', { limit: 2 })).length).toBe(2)
  })

  it('passes a query with no words through untouched', async () => {
    const seen: string[] = []
    await withSearchMorphology(async (query) => {
      seen.push(query)
      return []
    })('  — ', OPTS)
    expect(seen).toEqual(['  — '])
  })

  it('uses one index lookup for a long query and keeps the search options', async () => {
    const queryAtLimit = 'д'.repeat(200)
    const query = `${queryAtLimit}о`
    const seen: string[] = []
    const search = withSearchMorphology(async (value, opts) => {
      seen.push(value)
      if (value === query) expect(opts).toBe(OPTS)
      return [s('/a', 'A', 1, 'документация')]
    }, { prefixes: word => [`${word}а`] })

    await search(queryAtLimit, OPTS)
    expect(seen).toEqual([`${queryAtLimit}а`, queryAtLimit])
    seen.length = 0
    expect(await search(query, OPTS)).toHaveLength(1)
    expect(seen).toEqual([query])
  })

  it('limits spelling variants and passes longer phrases through in full', async () => {
    const seen: string[] = []
    const search = withSearchMorphology(async (value) => {
      seen.push(value)
      return []
    }, { prefixes: word => ['a', 'b', 'c', 'd'].map(suffix => word + suffix) })

    const query = Array.from({ length: 10 }, (_, i) => `term${i}`).join(' ')
    await search(query, OPTS)
    expect(seen).toHaveLength(41)
    expect(seen).toContain('term9')
    expect(seen).toContain('term9c')
    expect(seen).not.toContain('term9d')

    seen.length = 0
    await search(`${query} term10`, OPTS)
    expect(seen).toEqual([`${query} term10`])
  })
})

describe('stemmer', () => {
  it.each([
    ['кнопок', 'кноп'], ['кнопка', 'кноп'], ['кнопке', 'кноп'],
    ['сделок', 'сдел'], ['сделки', 'сдел'],
    ['список', 'спис'], ['списка', 'спис'], ['списков', 'спис'],
    ['настроек', 'настро'], ['настройки', 'настро'],
    ['обновить', 'обнов'], ['обновление', 'обнов'],
    ['большого', 'больш'], ['большими', 'больш'],
    ['тёмная', 'темн'], ['темной', 'темн'],
    ['реальном', 'реальн']
  ])('%s → %s', (word, stem) => {
    expect(searchPrefixes(word)[0]).toBe(stem)
  })

  it('also searches the stem with `ё` for each `е`', () => {
    expect(searchPrefixes('темная')).toEqual(['темн', 'тёмн'])
  })

  it('keeps a word whole when its stem would be too short', () => {
    expect(searchPrefixes('оно')).toEqual(['оно'])
  })

  it('follows Snowball on plain inflection', () => {
    expect(stemRussian('выпадающий')).toBe('выпада')
    expect(stemRussian('компонентов')).toBe('компонент')
    expect(stemRussian('событий')).toBe('событ')
  })
})

describe('query words', () => {
  it('drops prepositions while other words are left', () => {
    expect(searchTerms('иконки в кнопке').map(term => term.word)).toEqual(['иконки', 'кнопке'])
    expect(searchTerms('в').map(term => term.word)).toEqual(['в'])
  })

  it('splits on what the index splits on and drops repeats', () => {
    expect(searchTerms('css-переменные, css').map(term => term.word)).toEqual(['css', 'переменные'])
  })
})
