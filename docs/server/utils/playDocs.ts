import type { Surface } from './playCatalog'
import { kebabCase, pascalCase } from 'scule'
import { extractSections } from './extractSections'
import { fallbackSurface, playComponentNames, fetchComponentMetadata } from './componentMeta'
import { normalizeComponentName } from './normalizeComponentName'

const maxComponents = 10

// Only use component identifiers as lookup hints. Never interpolate a URL or
// instructions from the prompt into the documentation or the system message.
function componentNames(tags: string[], prompt: string) {
  const names = new Set<string>()
  const catalog = new Map(playComponentNames().map(name => [name.toLowerCase(), name]))
  const mentioned = prompt.match(/\b(?:[A-Z]|b24-[a-z])[a-zA-Z0-9-]{0,60}\b/g) ?? []
  for (const tag of [...mentioned, ...tags]) {
    if (!/^(?:[A-Z]|b24-[a-z])[a-zA-Z0-9-]{0,60}$/.test(tag)) continue
    const key = pascalCase(normalizeComponentName(tag)).toLowerCase()
    const name = catalog.get(key)
    if (name) names.add(name)
    if (names.size === maxComponents) break
  }
  return [...names]
}

type Member = { name: string, type?: string }

function signatures(members: Member[]) {
  return members.map(({ name, type }) => {
    if (!type || type.length > 180) return name
    return `${name}: ${type}`
  }).join('\n').slice(0, 1200)
}

async function reference(name: string, signal: AbortSignal, detailed: boolean) {
  const prose = name.startsWith('Prose')
  const section = prose ? 'typography' : 'components'
  const component = name.replace(/^Prose/, '')
  const groups = {
    'headers-and-text': ['H1', 'H2', 'H3', 'H4', 'H5', 'H6', 'P', 'A', 'Strong', 'Em', 'Blockquote', 'Hr'],
    'lists-and-tables': ['Table', 'Tr', 'Th', 'Td', 'Tbody', 'Thead', 'Ul', 'Ol', 'Li'],
    'images-and-embeds': ['Img'],
    'callout': ['Note', 'Caution', 'Warning', 'Tip'],
    'accordion': ['AccordionItem'],
    'tabs': ['TabsItem'],
    'code': ['Pre']
  }
  const slug = (prose && Object.entries(groups).find(([, tags]) => tags.includes(component))?.[0]) || kebabCase(component)
  const [result, markdown] = await Promise.all([
    fetchComponentMetadata(name, { signal }).catch(() => null),
    globalThis.$fetch<string>(`/raw/docs/${section}/${slug}.md`, { signal, retry: 0 }).catch(() => '')
  ])
  const metadata = result?.pascalName === playTag(name) ? result : fallbackSurface(playTag(name))
  if (!metadata && !markdown) return
  const usage = markdown ? (extractSections(markdown, ['usage']) || (prose ? markdown : '')).slice(0, detailed ? 1400 : 400) : ''
  const notes = markdown.split('\n').filter(line => /нативные HTML-атрибуты|^\p{Lu}.*`(?:onClick|closeOnClick|#\w+)`/u.test(line)).join('\n').slice(0, 800)
  const props: Member[] | undefined = metadata?.props
  return {
    name: playTag(name),
    props: props?.map(prop => prop.name),
    propTypes: detailed && props ? signatures(props) : undefined,
    events: metadata ? signatures(metadata.emits) : undefined,
    slots: metadata ? signatures(metadata.slots) : undefined,
    usage,
    notes,
    slug: usage ? slug : undefined
  }
}

export async function playDocs(tags: string[], prompt: string, client: AbortSignal) {
  const signal = AbortSignal.any([client, AbortSignal.timeout(2500)])
  const names = componentNames(tags, prompt)
  const pending = names.map((name, i) => reference(name, signal, i < 3).catch(() => undefined))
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

export const referenceInstructions = `Сверь каждый компонент B24 с документацией этой версии ниже. В ней props — свойства, events — события, slots — слоты, usage — пример. Учитывай kebab-case и camelCase, v-model и обработчики onClick.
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
