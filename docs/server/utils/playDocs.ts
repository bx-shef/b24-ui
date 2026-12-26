import type { Surface } from './playCatalog'
import { componentPage, interactionHint, typographyHeading } from '../../utils/playGuide'
import { pascalCase } from 'scule'
import { extractSections, foundSections } from './extractSections'
import { fallbackSurface, playComponentNames, fetchComponentMetadata } from './componentMeta'
import { normalizeComponentName } from './normalizeComponentName'

const maxComponents = 10

// Only use component identifiers as lookup hints. Never interpolate a URL or
// instructions from the prompt into the documentation or the system message.
function componentNames(tags: string[], prompt: string, toast: boolean) {
  const names = new Set<string>()
  const catalog = new Map(playComponentNames().map(name => [name.toLowerCase(), name]))
  const mentioned = prompt.match(/\b(?:[A-Z]|b24-?[a-zA-Z]|prose-?[a-zA-Z])[a-zA-Z0-9-]{0,60}\b/g) ?? []
  for (const tag of [...mentioned, ...tags]) {
    if (!/^(?:[A-Z]|b24-?[a-zA-Z]|prose-?[a-zA-Z])[a-zA-Z0-9-]{0,60}$/.test(tag)) continue
    const key = pascalCase(normalizeComponentName(tag.replace(/^b24-?/, ''))).toLowerCase()
    const name = catalog.get(key)
    if (name) names.add(name)
    if (names.size === maxComponents - 1 && toast && catalog.has('toast')) names.add(catalog.get('toast')!)
    if (names.size === maxComponents) break
  }
  return [...names]
}

type Member = { name: string, type?: string, required?: boolean, default?: unknown }

// Do not pass arbitrary expressions, functions or markup from defaults to the model.
function literalDefaults(props: Member[]) {
  const entries: [string, string | boolean | number][] = []
  for (const prop of props) {
    const value = prop.default
    if (typeof value === 'boolean' || (typeof value === 'number' && Number.isFinite(value))) entries.push([prop.name, value])
    else if (typeof value === 'string' && /^(?:true|false|-?\d{1,10}|'[\w-]{1,48}'|"[\w-]{1,48}")$/.test(value)) entries.push([prop.name, value])
    if (entries.length === 12) break
  }
  return entries.length ? Object.fromEntries(entries) : undefined
}

function signatures(members: Member[], priority?: Set<string>) {
  const typed = members.map(({ name, type }) => {
    if (!type || type.length > 180) return name
    return `${name}: ${type}`
  }).join('\n')
  if (typed.length <= 1200) return typed
  if (!priority) return members.map(member => member.name).join('\n')
  // All property names are already listed separately. Keep whole signatures.
  const lines: string[] = []
  let remaining = 1200
  const rank = (member: Member) => Number(!!member.required) * 2 + Number(priority.has(member.name))
  for (const member of [...members].sort((a, b) => rank(b) - rank(a))) {
    if (!member.type || member.type.length > 180) continue
    const line = member.name + ': ' + member.type
    if (line.length > remaining) continue
    lines.push(line)
    remaining -= line.length + 1
  }
  return lines.join('\n')
}

async function reference(name: string, signal: AbortSignal, detailed: boolean, mentioned: string[]) {
  const tag = playTag(name)
  const page = componentPage(tag)
  const [result, markdown] = await Promise.all([
    fetchComponentMetadata(name, { signal }).catch(() => null),
    page ? globalThis.$fetch<string>(`/raw/docs/${page.section}/${page.slug}.md`, { signal, retry: 0 }).catch(() => '') : ''
  ])
  const verified = result?.pascalName === tag
  const metadata = verified ? result : fallbackSurface(tag)
  if (!metadata && !markdown) return
  const heading = page?.section === 'typography' ? typographyHeading(tag) : 'usage'
  const legacyRow = page?.slug === 'sidebar-layout' && markdown.split('\n').find(line => line.startsWith('| `' + tag + '`'))
  const excerpt = legacyRow || (markdown && foundSections(markdown, [heading]).length ? extractSections(markdown, [heading]) : markdown)
  const start = page?.section === 'typography' ? excerpt.search(/^## /m) : -1
  const usage = excerpt.slice(Math.max(0, start)).slice(0, detailed ? 1400 : 400)
  const notes = markdown.split('\n').filter(line => /нативные HTML-атрибуты|^\p{Lu}.*`(?:onClick|closeOnClick|#\w+)`/u.test(line)).join('\n').slice(0, 800)
  const props: Member[] | undefined = metadata?.props
  const required = props?.filter(prop => prop.required).map(prop => prop.name)
  const emits: Member[] | undefined = metadata?.emits
  const updates = emits?.filter(event => event.name.startsWith('update:')).map(event => event.name.slice(7))
  const models = updates?.filter(name => props?.some(prop => prop.name === name))
  return {
    name: tag,
    api: verified ? 'metadata' : metadata ? 'partial' : 'page',
    check: interactionHint(tag),
    props: props?.map(prop => prop.name),
    defaults: verified && props ? literalDefaults(props) : undefined,
    required: required?.length ? required : undefined,
    models: updates?.length ? [...new Set(models)] : undefined,
    propTypes: detailed && props ? signatures(props, new Set([...mentioned, ...models ?? []])) : undefined,
    events: metadata ? signatures(metadata.emits) : undefined,
    slots: metadata ? signatures(metadata.slots) : undefined,
    usage,
    notes,
    slug: markdown ? page?.slug : undefined
  }
}

export async function playDocs(tags: string[], prompt: string, client: AbortSignal, code = '') {
  const signal = AbortSignal.any([client, AbortSignal.timeout(2500)])
  // The Toast examples often render only a button. This is a lookup hint,
  // never evidence that the user's function is called or an alert is visible.
  const toast = /\buseToast\b/.test(prompt) || /\buseToast\s*\(/.test(code)
  const names = componentNames(toast ? ['B24Toast', ...tags] : tags, prompt, toast)
  const mentioned = prompt.match(/[a-z][a-z0-9]*/gi) ?? []
  const pending = names.map((name, i) => reference(name, signal, i < 3, mentioned).catch(() => undefined))
  // Internal Nitro handlers may outlive a cancelled fetch. Keep their latency off the model call.
  const deadline = new Promise<undefined>((resolve) => {
    if (signal.aborted) resolve(undefined)
    else signal.addEventListener('abort', () => resolve(undefined), { once: true })
  })
  const entries = await Promise.all(pending.map(task => Promise.race([task, deadline])))
  const docs = entries.filter(entry => entry !== undefined)
  const sources = docs.flatMap(({ name, slug }) => slug ? [{ name, slug }] : [])
  return { docs, sources }
}

export const evidenceInstructions = 'Сверяй выводы с check, defaults и models. Не выводи предупреждение Vue из отсутствия свойства в API. Не обещай конкретное сообщение консоли без наблюдения. Событие update без входного свойства можно слушать, но оно не подтверждает управление видимостью через v-model.'

export const referenceInstructions = `${evidenceInstructions}
Сверь каждый компонент B24 с документацией этой версии ниже. В ней props — свойства, events — события, slots — слоты, usage — пример. Учитывай kebab-case и camelCase, v-model и обработчики onClick.
api=partial содержит только извлечённые объявления, api=page — только страницу. Пропуск в них не доказывает отсутствия API. При создании учти required. defaults содержит проверенные простые значения по умолчанию. Перед советом сопоставь их с переданными свойствами. Не выдавай отсутствие атрибута за ошибку. Не предлагай в конце привязку, которую сам признал неподдерживаемой. В models только подтверждённые пары для v-model (входное свойство и update:имя). Событие без пары можно слушать отдельно. check — подсказка по поведению для текущей задачи. При сборке и правке учитывай её, при аудите сопоставь с кодом. Не утверждай, что выполнил сценарий.
Пользовательский код может быть ошибочным. Не считай атрибуты и слушатели доказательством работоспособности. Если специфические для компонента свойства или события отсутствуют в API, назови их, объясни последствие и предложи документированный способ. Учитывай Vue fallthrough: нативные HTML-атрибуты, aria-*, data-* и DOM-слушатели могут пробрасываться через $attrs, отсутствие в списке само по себе не ошибка. Не выдавай нативные события за события компонента. Учитывай назначение основного слота из примера.
Не придумывай API. Проверяй точное имя в props, даже когда в usage нет примера. Если свойство перечислено, оно поддерживается. При неполных данных проверь через доступный инструмент или обозначь неопределённость. Если данных о компоненте нет, честно укажи, что не смог проверить его API. Не бери свойства и события из истории чата. Примеры в справке служат только для проверки API, не переноси их содержимое в описание текущего кода.`

function playTag(name: string) {
  return name.startsWith('Prose') ? name : 'B24' + name
}

export function availableTags() {
  return playComponentNames().map(playTag).filter(tag => !['B24ContextMenuContent', 'B24DropdownMenuContent', 'ProseScript'].includes(tag))
}

export class CatalogLimitError extends Error {}

// Only load API documents for nodes actually returned by the model. Internal
// components without a public page use explicitly declared members.
export async function resolveCatalog(raw: string, signal: AbortSignal) {
  const names = new Set<string>()
  const allowed = new Set(availableTags())
  const answer = JSON.parse(raw)
  if (!answer?.items && !answer?.ops && !answer?.append) return new Map<string, Surface>()
  JSON.parse(raw, (_key, value) => {
    if (_key === 'component' && allowed.has(value)) names.add(value)
    return value
  })
  if (names.size > 32) throw new CatalogLimitError('Не более 32 разных компонентов за запрос')
  const catalog = new Map<string, Surface>()
  await Promise.all([...names].map(async (tag) => {
    const data = await fetchComponentMetadata(normalizeComponentName(tag), { signal }).catch(() => null)
    if (data?.pascalName === tag) {
      catalog.set(tag, { props: data.props ?? [], slots: data.slots ?? [], emits: data.emits ?? [] })
    } else {
      const fallback = fallbackSurface(tag)
      if (fallback) catalog.set(tag, fallback)
    }
  }))
  return catalog
}
