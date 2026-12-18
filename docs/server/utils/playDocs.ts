import { kebabCase, pascalCase } from 'scule'
import { parse } from 'vue/compiler-sfc'
import { extractSections } from './extractSections'
import { playComponentNames, fetchComponentMetadata } from './componentMeta'
import { normalizeComponentName } from './normalizeComponentName'

const maxComponents = 10

// Read only the SFC template, including nested slots. Never compile or execute user code.
function templateTags(code: string) {
  const tags: string[] = []
  try {
    const root = parse(code, { sourceMap: false }).descriptor.template?.ast
    const queue = [...(root?.children ?? [])]
    for (const node of queue) {
      if (node.type !== 1) continue
      if (/^(?:B24[A-Z]|b24-[a-z])/.test(node.tag)) tags.push(node.tag)
      queue.push(...node.children)
    }
  } catch {
    // Incomplete SFC while editing. Explicit mentions are still useful.
  }
  return tags
}

// Only use component identifiers as lookup hints. Never interpolate a URL or
// instructions from the prompt into the documentation or the system message.
function componentNames(code: string, prompt: string) {
  const names = new Set<string>()
  const catalog = new Map(playComponentNames().map(name => [name.toLowerCase(), name]))
  const mentioned = prompt.match(/\b(?:B24[A-Z]|b24-[a-z])[a-zA-Z0-9-]{0,60}\b/g) ?? []
  for (const tag of [...templateTags(code), ...mentioned]) {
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
  const slug = kebabCase(name)
  const [result, markdown] = await Promise.all([
    fetchComponentMetadata(name, { signal }).catch(() => null),
    globalThis.$fetch<string>(`/raw/docs/components/${slug}.md`, { signal, retry: 0 }).catch(() => '')
  ])
  const metadata = result?.pascalName === `B24${name}` ? result : null
  if (!metadata && !markdown) return
  const usage = markdown ? extractSections(markdown, ['usage']).slice(0, detailed ? 1400 : 400) : ''
  const notes = markdown.split('\n').filter(line => /нативные HTML-атрибуты|^\p{Lu}.*`(?:onClick|closeOnClick|#\w+)`/u.test(line)).join('\n').slice(0, 800)
  const props: Member[] | undefined = metadata?.props
  return {
    name: `B24${name}`,
    props: props?.map(prop => prop.name),
    propTypes: detailed && props ? signatures(props) : undefined,
    events: metadata ? signatures(metadata.emits) : undefined,
    slots: metadata ? signatures(metadata.slots) : undefined,
    usage,
    notes,
    slug: usage ? slug : undefined
  }
}

export async function playDocs(code: string, prompt: string, client: AbortSignal) {
  const signal = AbortSignal.any([client, AbortSignal.timeout(2500)])
  const names = componentNames(code, prompt)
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
Не придумывай API. Если данных о компоненте нет, честно укажи, что не смог проверить его API. Не бери свойства и события из истории чата. Примеры в справке служат только для проверки API, не переноси их содержимое в описание текущего кода.`
