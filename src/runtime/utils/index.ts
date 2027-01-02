import { defu } from 'defu'
import { isEqual } from 'ohash/utils'
import { withTrailingSlash, withLeadingSlash, joinURL } from 'ufo'
import type { GetItemKeys } from '../types/utils'
import type { IconComponent } from '../types/icons'
import icons from '../dictionary/components'
import { iconComponent } from './icon'
import { assertNoPrototypeKeys, isIndexKey, isPrototypeKey, ownContainer } from './prototype-guard'

/**
 * A new object with only `keys` copied across. Shallow; missing keys become
 * `undefined` rather than being skipped.
 */
export function pick<Data extends object, Keys extends keyof Data>(data: Data, keys: Keys[]): Pick<Data, Keys> {
  const result = {} as Pick<Data, Keys>

  for (const key of keys) {
    result[key] = data[key]
  }

  return result
}

/**
 * A shallow copy of `data` without `keys`. Used throughout the components to
 * split a props object into the part that is forwarded and the part that is
 * consumed.
 */
export function omit<Data extends object, Keys extends keyof Data>(data: Data, keys: Keys[]): Omit<Data, Keys> {
  const result = { ...data }

  for (const key of keys) {
    // eslint-disable-next-line @typescript-eslint/no-dynamic-delete
    delete result[key]
  }

  return result as Omit<Data, Keys>
}

/**
 * Splits a dotted path. Segments stay strings: property access coerces them
 * anyway, and casting with `Number()` first made `'a.0x10'` read `a[16]` and
 * `'a.01'` read `a[1]` (nuxt/ui@4bfd115).
 */
function toPath(path: (string | number)[] | string): (string | number)[] {
  return typeof path === 'string' ? path.split('.') : path
}

/**
 * Reads a nested value by path — `'user.address.city'` or
 * `['items', 0, 'label']` — returning `defaultValue` if any step is missing.
 *
 * Prototype-safe against the reads that matter: a step naming `__proto__`,
 * `constructor` or `prototype` is refused *unless the object owns it*, so a
 * path cannot hand back a live intrinsic. A data model may legitimately carry
 * a field called `constructor` — parsed from JSON, say — which is why the
 * check is ownership on top of the name rather than the name alone (#92).
 *
 * Only those three names are checked. `get({}, 'toString')` still returns the
 * inherited function; reads are total by contract and that one is harmless,
 * while `set()` refuses the same path outright because a write is not.
 *
 * @param object The object to read from.
 * @param path Dot-notation string, or an array of keys and indices.
 * @param defaultValue Returned when the path does not resolve.
 */
export function get(object: Record<string, any> | undefined, path: (string | number)[] | string, defaultValue?: any): any {
  let result: any = object

  for (const key of toPath(path)) {
    if (result === undefined || result === null) {
      return defaultValue
    }

    // Refused only when the key is *not* the object's own: a data model may
    // legitimately carry a field named `constructor`, and blocking by name
    // alone made it unreadable. What must never be handed back is the live
    // prototype the caller reaches by inheritance — that is the first half of
    // every pollution chain, and it is never what a `labelKey` meant. Treated
    // as "not found" rather than thrown, because reads are expected to be
    // total and a default is what every other missing path returns.
    if (isPrototypeKey(key) && !Object.hasOwn(result, key)) {
      return defaultValue
    }

    result = result[key]
  }

  return result !== undefined ? result : defaultValue
}

/**
 * Writes a nested value by path, creating what is missing along the way — an
 * array where the next segment is an index (`items.0.label`), a plain object
 * otherwise — and replacing a primitive that sits where a container is needed.
 *
 * Neither this nor `get()` is reachable from inside b24ui — nothing in `src/`
 * calls `set()`, and every `get()` path the components pass is an
 * author-written `labelKey` / `valueKey`. Both are on the public `./utils`
 * entry though, so the guard is for the consumer who forwards a path that came
 * from somewhere less trustworthy. See `utils/prototype-guard.ts` for what is
 * being defended against.
 *
 * Stricter than `get()` in both directions. The three prototype names are
 * refused outright rather than only when inherited, and the walk descends only
 * through *own* containers — copying an inherited one rather than writing
 * through it — so `set({}, 'toString.x', 1)` cannot reach a shared intrinsic
 * even though no segment of that path is a reserved word (#92).
 *
 * @param object The object to write into. Mutated.
 * @param path Dot-notation string, or an array of keys and indices.
 * @param value The value to write.
 * @throws {TypeError} if any path segment names `__proto__`, `constructor` or
 * `prototype`. Unlike a read there is no sensible value to return instead: the
 * caller's data model ends up in a state they do not believe it is in either
 * way, and an exception is the outcome they can catch.
 */
export function set(object: Record<string, any>, path: (string | number)[] | string, value: any): void {
  const keys = toPath(path)

  assertNoPrototypeKeys(keys, 'set()')

  keys.reduce((acc, key, i) => {
    if (i === keys.length - 1) {
      acc[key] = value
      return acc[key]
    }

    return ownContainer(acc, key, isIndexKey(keys[i + 1]))
  }, object)
}

/**
 * Index of the first item whose `valueKey` field equals `value`, or `-1`.
 * Timeline and Stepper resolve their active item through this.
 *
 * Compared by identity, not by `compare()` — this is the lookup for a
 * `modelValue` that is already a primitive.
 */
export function itemValueIndex<T>(items: T[], value: unknown, valueKey: string): number {
  return items.findIndex(item => get(item as Record<string, any>, valueKey) === value)
}

/**
 * `parseFloat`, but returns the input unchanged when it is not numeric — so an
 * empty input stays `''` instead of becoming `NaN`, and a numeric string
 * arrives as a number.
 */
export function looseToNumber(val: any): any {
  const n = Number.parseFloat(val)
  return Number.isNaN(n) ? val : n
}

/**
 * Whether two selection values are the same, as the menus and selects mean it.
 *
 * Strings compare by identity, and that check runs *first* — a `comparator`
 * is not consulted for a string value, so a predicate meant to loosen string
 * matching has no effect here. Objects compare deeply by default, which is
 * what makes a `modelValue` rebuilt from JSON still match the item it came
 * from. `comparator` narrows that: a key name compares by that field alone —
 * `'id'` is the usual answer for records — and a function decides for itself.
 * `undefined` on either side is never equal to anything.
 *
 * @param value The candidate.
 * @param currentValue The current selection.
 * @param comparator A key to compare by, or a predicate.
 */
export function compare<T>(value?: T, currentValue?: T, comparator?: string | ((a: T, b: T) => boolean)) {
  if (value === undefined || currentValue === undefined) {
    return false
  }

  if (value === null || currentValue === null) {
    return value === currentValue
  }

  if (typeof value === 'string') {
    return value === currentValue
  }

  if (typeof comparator === 'function') {
    return comparator(value, currentValue)
  }

  if (typeof comparator === 'string') {
    return get(value!, comparator) === get(currentValue!, comparator)
  }

  return isEqual(value, currentValue)
}

/**
 * Whether a value counts as "nothing selected".
 *
 * `false` and `0` are values, not emptiness — a checkbox bound to `false` is
 * answered, and a quantity of `0` is a quantity. Empty strings, empty arrays,
 * empty objects, `null` and `undefined` are empty.
 */
export function isEmpty(value: unknown): boolean {
  if (value == null) {
    return true
  }

  if (typeof value === 'boolean' || typeof value === 'number') {
    return false
  }

  if (typeof value === 'string') {
    return value.trim().length === 0
  }

  if (Array.isArray(value)) {
    return value.length === 0
  }

  if (value instanceof Map || value instanceof Set) {
    return value.size === 0
  }

  if (value instanceof Date || value instanceof RegExp || typeof value === 'function') {
    return false
  }

  if (typeof value === 'object') {
    for (const _ in value as object) {
      if (Object.prototype.hasOwnProperty.call(value, _)) {
        return false
      }
    }
    return true
  }

  return false
}

/**
 * The item of `items` that matches `value`, compared like `compare()` does:
 * by `valueKey` when items are objects, by `by` when given.
 *
 * @param items The list to search.
 * @param value The value to look for.
 * @param options Where to find an item's value.
 * @param options.valueKey Field holding an item's value. Omit when items are
 *   primitives.
 * @param options.by Passed to `compare` as its comparator.
 */
export function findItem<T extends Array<any>, V>(
  items: T,
  value: V | undefined | null,
  options: {
    valueKey?: GetItemKeys<T>
    by?: string | ((a: any, b: any) => boolean)
  } = {}
): T[number] | undefined {
  const { valueKey, by } = options

  return items.find((item) => {
    const itemValue = (typeof item === 'object' && item !== null && valueKey)
      ? get(item, valueKey as string)
      : item
    return compare(itemValue, value, by)
  })
}

/**
 * The selected item (or items with `multiple`) for a model value, which is what
 * the trigger slots of `Select`, `SelectMenu` and `InputMenu` receive as `item`.
 *
 * Without `valueKey` the model value is the item itself, so it is kept when
 * `items` no longer holds it (async items); with `valueKey` an unmatched value
 * yields `undefined`.
 *
 * @param items The list to search.
 * @param value The current selection.
 * @param options Where to find an item's value.
 * @param options.valueKey Field holding an item's value.
 * @param options.by Passed to `compare` as its comparator.
 * @param options.multiple Treat `value` as an array and return the matching items.
 */
export function getSelectedItem<T extends Array<any>>(
  items: T,
  value: unknown,
  options: {
    valueKey?: GetItemKeys<T>
    by?: string | ((a: any, b: any) => boolean)
    multiple?: boolean
  } = {}
): T[number] | T[number][] | undefined {
  const { multiple, ...findOptions } = options

  // Without `valueKey` the model value is the item itself, so keep it when `items` no longer contains it (e.g. async items).
  const resolve = (v: unknown) => findItem(items, v, findOptions) ?? ((findOptions.valueKey || v == null) ? undefined : v)

  if (multiple) {
    return Array.isArray(value) ? value.map(resolve).filter(item => item !== undefined) : []
  }

  return resolve(value)
}

/**
 * The label to show for a selected value.
 *
 * Looks the value up in `items` and reads `labelKey` off what it finds. A
 * value with no matching item is displayed as-is, so a free-typed entry in an
 * `InputMenu` still reads back — that fallback is the reason this is not a
 * one-line `find`.
 *
 * @param items The list to search.
 * @param value The current selection.
 * @param options Where to find an item's value and label.
 * @param options.valueKey Field holding an item's value. Omit when items are
 *   primitives.
 * @param options.labelKey Field holding an item's label.
 * @param options.by Passed to `compare` as its comparator.
 */
export function getDisplayValue<T extends Array<any>, V>(
  items: T,
  value: V | undefined | null,
  options: {
    valueKey?: GetItemKeys<T>
    labelKey?: GetItemKeys<T>
    by?: string | ((a: any, b: any) => boolean)
  } = {}
): string | undefined {
  const { valueKey, labelKey, by } = options

  const foundItem = findItem(items, value, { valueKey, by })

  if (isEmpty(value) && foundItem) {
    return labelKey ? get(foundItem as Record<string, any>, labelKey as string) : undefined
  }

  if (isEmpty(value)) {
    return undefined
  }

  const source = foundItem ?? value

  if (source === null || source === undefined) {
    return undefined
  }

  if (typeof source === 'object') {
    return labelKey ? get(source as Record<string, any>, labelKey as string) : undefined
  }

  return String(source)
}

/**
 * Whether an items array is grouped (an array of arrays) rather than flat.
 * A type guard, so the caller can branch without a cast — the menus accept
 * both shapes and render a separator between groups.
 */
export function isArrayOfArray<
  A extends any[] | any[][]
>(item: A): item is A extends Array<infer T>
  ? T extends any[]
    ? T[]
    : never
  : never {
  return Array.isArray(item[0])
}

/**
 * @deprecated Pass class overrides directly to the theme slot function.
 * Joins the class an `app.config` theme override contributes with the one
 * passed as a prop, in that order — so the prop wins under `twMerge`. Returns
 * `''` when neither is set, which keeps an empty `class` attribute out of the
 * markup.
 */
export function mergeClasses(appConfigClass?: string | string[], propClass?: string) {
  if (!appConfigClass && !propClass) {
    return ''
  }

  return [
    ...(Array.isArray(appConfigClass) ? appConfigClass : [appConfigClass]),
    propClass
  ].filter(Boolean)
}

/**
 * Flattens a slot's rendered children into plain text, descending through
 * nested elements and default slots.
 *
 * Needed where a component has to know what its slot says rather than just
 * render it — a `Kbd` reading its own key, a tooltip falling back to its
 * trigger's label.
 */
export function getSlotChildrenText(children: any) {
  return children.map((node: any) => {
    if (!node.children || typeof node.children === 'string') return node.children || ''
    else if (Array.isArray(node.children)) return getSlotChildrenText(node.children)
    else if (node.children.default) return getSlotChildrenText(node.children.default())
  }).join('')
}

/**
 * Strips the backticks at both ends of a string.
 *
 * Done by index, not with `/^`+|`+$/g`: the `` `+$ `` half is quadratic on a long run of
 * backticks that is not at the end (CodeQL js/polynomial-redos), and this text comes from a page.
 */
function trimEdgeBackticks(text: string): string {
  let start = 0
  let end = text.length
  while (start < end && text.charCodeAt(start) === 96) start++
  while (end > start && text.charCodeAt(end - 1) === 96) end--
  return text.slice(start, end)
}

/**
 * Removes spaces and tabs before every line break.
 *
 * Linear on purpose: `/[ \t]+\n/g` retries from each position of a long run of spaces that is
 * never followed by a newline, which is quadratic. The last line is left alone, as the regex
 * left it (only whitespace followed by `\n` went), and `extractPromptText` trims it afterwards.
 */
function trimLineEnds(text: string): string {
  const lines = text.split('\n')
  for (let i = 0; i < lines.length - 1; i++) {
    const line = lines[i]!
    let end = line.length
    while (end > 0 && (line.charCodeAt(end - 1) === 32 || line.charCodeAt(end - 1) === 9)) end--
    lines[i] = line.slice(0, end)
  }
  return lines.join('\n')
}

const PROMPT_BLOCK_TAGS = new Set(['p', 'h1', 'h2', 'h3', 'h4', 'h5', 'h6', 'blockquote'])

function walkPromptElement(node: Node): string {
  if (node.nodeType === 3) {
    const text = node.textContent || ''
    // Pure-whitespace text nodes that span newlines are HTML-formatting
    // artifacts between block elements and should be ignored.
    if (text.includes('\n') && !text.trim()) return ''
    return text
  }
  if (node.nodeType !== 1) return ''

  const element = node as Element
  const tag = element.tagName.toLowerCase()

  let inner = ''
  node.childNodes.forEach((child) => {
    inner += walkPromptElement(child)
  })

  if (PROMPT_BLOCK_TAGS.has(tag)) return `${inner}\n\n`
  if (tag === 'pre') return `\n\`\`\`\n${trimEdgeBackticks(inner)}\n\`\`\`\n\n`
  if (tag === 'ul' || tag === 'ol') return `${inner}\n`
  if (tag === 'li') return `- ${inner}\n`
  if (tag === 'br') return '\n'
  if (tag === 'hr') return '\n---\n\n'
  if (tag === 'code') return `\`${inner}\``
  if (tag === 'strong' || tag === 'b') return `**${inner}**`
  if (tag === 'em' || tag === 'i') return `*${inner}*`
  if (tag === 'a') {
    const href = element.getAttribute('href')
    return href ? `[${inner}](${href})` : inner
  }

  return inner
}

/**
 * Reads an element's visible text the way a chat prompt means it: block-level
 * tags become line breaks, runs of blank lines collapse to one, and trailing
 * whitespace goes.
 *
 * `textContent` would run the paragraphs together; `innerText` is not
 * available server-side and depends on layout.
 */
export function extractPromptText(el: Element | null | undefined): string {
  if (!el) return ''
  return trimLineEnds(walkPromptElement(el))
    .replace(/\n{3,}/g, '\n\n')
    .trim()
}

/**
 * Resolve an icon component by name from `dictionary/icons.ts`.
 *
 * Accepts both short camelCase aliases used internally (`"tip"`, `"warning"`,
 * `"info"`) and PascalCase named icons exposed to markdown authors via
 * `iconName` (`"InfoCircleIcon"`, `"GitHubIcon"`, ...). Returns `undefined`
 * when the name is not in the dictionary.
 */
export function resolveIcon(name?: string | null, dictionary = icons): IconComponent | undefined {
  if (!name || !Object.hasOwn(dictionary, name)) return undefined
  return (dictionary as Record<string, IconComponent>)[name]
}

/**
 * Resolves a variant engine slot object into plain class strings,
 * threading the caller's per-slot `b24ui` overrides through each slot function.
 *
 * What turns `b24ui.base({ class: … })` into something a template can bind.
 */
export function transformUI(ui: any, uiProp?: any) {
  return Object.entries(ui).reduce((acc, [key, value]) => {
    acc[key] = typeof value === 'function' ? value({ class: uiProp?.[key] }) : value
    return acc
  }, { ...(uiProp || {}) })
}

/**
 * Prefixes an absolute path with the app's `baseURL`, unless it already
 * carries it.
 *
 * Protocol-relative (`//host/…`) and external URLs are left alone. Idempotent,
 * so a path that has been through this once does not gain a second prefix —
 * which is what happens when a link is resolved in both a parent and a child.
 */
export function resolveBaseURL(path?: string, baseURL?: string): string | undefined {
  if (path?.startsWith('/') && !path.startsWith('//')) {
    const _base = withLeadingSlash(withTrailingSlash(baseURL || '/'))
    if (_base !== '/' && !path.startsWith(_base)) {
      return joinURL(_base, path)
    }
  }
  return path
}

/**
 * Whether a value is a plain object Vue would compile from a `template` string at render time,
 * or a forged VNode, like one parsed from JSON in untrusted markdown (`:as='{"template":"..."}'`).
 * Components built by the app always carry a `render`, `ssrRender` or `setup` function.
 */
export function isUnsafeComponent(value: unknown, depth = 0): boolean {
  if (!value || typeof value !== 'object') return false
  if (depth > 8) return true

  const component = value as Record<string, any>
  if (typeof component.render === 'function' || typeof component.ssrRender === 'function' || typeof component.setup === 'function') return false

  // A VNode or built-in (Teleport, Suspense, KeepAlive) marker is never valid `as` or icon data:
  // a forged one would render its `type` and `props` as is, `innerHTML` included.
  // Vue also unwraps a `__v_raw` key in development, after this check (a real reactive proxy
  // doesn't own it). The built-ins themselves carry functions (`process`), JSON never does.
  if ((component.__v_isVNode || component.__isTeleport || component.__isSuspense || component.__isKeepAlive || Object.hasOwn(component, '__v_raw')) && !Object.values(component).some(item => typeof item === 'function')) return true

  // Vue's full build also compiles an element-like `template` (`nodeType` + `innerHTML`)
  return typeof component.template === 'string'
    || (typeof component.template === 'object' && component.template !== null)
    || isUnsafeComponent(component.extends, depth + 1)
    || (Array.isArray(component.mixins) && component.mixins.some(mixin => isUnsafeComponent(mixin, depth + 1)))
}

// Elements that run or load code from their content or attributes (`srcdoc`, `data`, …)
const UNSAFE_TAGS = new Set(['script', 'style', 'iframe', 'frame', 'frameset', 'object', 'embed', 'applet', 'base', 'link', 'meta', 'noscript'])

/**
 * Whether a value is unsafe to render as an element or component through `as`:
 * an unsafe component object, or a tag like `script` or `iframe`.
 */
export function isUnsafeAs(value: unknown): boolean {
  // A string that isn't a plain tag name (`img src=x onerror=…`) ends up as raw markup in the opening tag
  if (typeof value === 'string') return !/^[a-z][a-z0-9-]*$/i.test(value) || UNSAFE_TAGS.has(value.toLowerCase())
  return isUnsafeComponent(value)
}

const ICON_NAME_RE = /^(?:i-[a-z0-9]+(?:-[a-z0-9]+)+|[a-z0-9]+(?:-[a-z0-9]+)*:[a-z0-9]+(?:-[a-z0-9]+)*)$/

/**
 * Whether a value is an Iconify icon name: `i-bx24-outline-check-l` (the `@nuxt/icon` form) or
 * `bx24:outline-check-l`. Nothing else passes — no spaces, quotes, `<`, `=`, upper case — so a
 * name can't carry markup (bx-shef/b24-ui#69).
 */
export function isIconName(value: unknown): value is string {
  return typeof value === 'string' && value.length <= 128 && ICON_NAME_RE.test(value)
}

/**
 * Whether a value is unsafe to render as an icon. An icon is an Iconify name (`isIconName`), which
 * `safeIcon` / `useComponentProps` turn into a `B24Icon` before it reaches `<Component :is>`, or a
 * component: a function, or an object with a real `render`, `ssrRender` or `setup` function.
 * Any other string is dropped, since `<Component :is="'img src=x onerror=…'">` resolves to a raw
 * tag on SSR, and so is an object
 * `isUnsafeComponent` rejects (`template`, `__v_raw`, a forged VNode, …) or one without a
 * function to render with (`{ render: 'x' }` throws and takes the subtree down on SSR).
 * Booleans (`externalIcon: false`), functions and nullish values pass.
 */
export function isUnsafeIcon(value: unknown): boolean {
  if (typeof value === 'string') return !isIconName(value)
  if (!value || typeof value !== 'object') return false

  const component = value as Record<string, any>
  const renders = typeof component.render === 'function' || typeof component.ssrRender === 'function' || typeof component.setup === 'function'

  return !renders || isUnsafeComponent(value)
}

/**
 * Whether an object handed to `<Component :is>` as content (a Toast `title` / `description`)
 * would compile a `template`, unwrap a `__v_raw`, extend such a component or have nothing to render with. A real VNode
 * (`h()`, `createVNode()`) is a plain object too and cannot be told from a forged one, so
 * anything carrying `__v_isVNode` is left alone: a VNode is code the application built, and
 * must not be fed from untrusted JSON.
 */
export function isUnsafeContent(value: unknown): boolean {
  if (!value || typeof value !== 'object') return false
  if ((value as Record<string, unknown>).__v_isVNode) return false

  return isUnsafeIcon(value)
}

/**
 * Returns an icon ready for `<Component :is>` / `h()`: a component as is, an Iconify name
 * (`i-bx24-outline-check-l`) as a component rendering `B24Icon` with it, or `undefined` when
 * `isUnsafeIcon` rejects the value, e.g. an `item.icon` coming from untrusted markdown or JSON.
 * A string never reaches `:is` itself. Compute it once and use the result in `v-if` and `:is` alike.
 */
export function safeIcon<T>(value: T): Exclude<T, string> | IconComponent | undefined {
  if (isUnsafeIcon(value)) return undefined
  return typeof value === 'string' ? iconComponent(value) : value as Exclude<T, string>
}

/**
 * Drops attributes holding a value `isUnsafeComponent` rejects (or an `as` that `isUnsafeAs`
 * rejects), for components forwarding `$attrs` to a Reka part that renders its `as`.
 */
export function omitUnsafeAttrs(attrs: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(Object.entries(attrs).filter(([key, value]) => key === 'as' ? !isUnsafeAs(value) : !isUnsafeComponent(value)))
}

/**
 * Resolves an `as` prop that accepts either a single element / component (applied to `root`)
 * or an object targeting multiple elements, e.g. `{ root: 'div', title: 'h3' }`.
 */
export function resolveAs<T extends { root: any }>(as: any, defaults: T): T {
  if (isUnsafeAs(as)) return defaults

  if (
    typeof as === 'string'
    || typeof as === 'function'
    || typeof as?.render === 'function'
    || typeof as?.setup === 'function'
    // Components inheriting their `render` or `setup`
    || !!as?.extends
    || !!as?.mixins
  ) {
    return { ...defaults, root: as }
  }

  return defu(Object.fromEntries(Object.entries(as ?? {}).filter(([, value]) => !isUnsafeAs(value))), defaults) as T
}

export * from './content'
/** Render chip labels from schema metadata. */
export { buildFilterSummary } from './filterSnapshot'
/** Create panel state from JSON or structured conditions. */
export { createFilterSnapshot } from './filterSnapshot'
/** Bind independent layout and last-view stores. */
export { createFilterStorage } from './filterStorage'
/** Resolve startup precedence for a filter. */
export { resolveFilterView } from './filterStorage'
/** Bind versioned personal presets to a storage backend. */
export { createPresetStore } from './presetStore'
export type { AsyncFilterStorage, LayoutState, LayoutStore, ViewState, ViewStore } from './filterStorage'
export type { PresetStore, PresetScope, FilterPreset, FilterScope } from '../types/filter'

/** Markdown links can use a URL or a Vue Router location. */
export function isUnsafeProseLink(value: unknown): boolean {
  if (Array.isArray(value)) return true
  const url = value && typeof value === 'object' && 'path' in value ? value.path : value
  if (url !== value && url != null && typeof url !== 'string') return true
  if (typeof url !== 'string') return false

  // eslint-disable-next-line no-control-regex
  const normalized = url.replace(/[\u0000-\u0020\u007F]/g, '')
  if (/^data:/i.test(normalized)) {
    // Keep inert downloads and raster images. Other data URLs can carry documents.
    return !/^data:(?:text\/csv|image\/(?:png|jpeg|gif|webp|avif|bmp))[;,]/i.test(normalized)
  }
  return /^(?:javascript|vbscript):/i.test(normalized)
}

/**
 * Keep primitive fallthrough attributes from Markdown and Vue's class, style
 * and merged event handlers. Only declared props may carry structured data.
 */
export function omitObjectAttrs(attrs: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(Object.entries(attrs).filter(([key, value]) =>
    key === 'class' || key === 'style' || value == null || typeof value !== 'object'
    || (/^on[^a-z]/.test(key) && Array.isArray(value) && value.length > 0 && value.every(item => typeof item === 'function'))
  ))
}

/** Fallthrough attributes can also supply a URL, including HTML's case-insensitive href. */
export function omitUnsafeProseLinkAttrs(attrs: Record<string, unknown>): Record<string, unknown> {
  return Object.fromEntries(Object.entries(omitObjectAttrs(attrs)).filter(([key, value]) => !['href', 'to'].includes(key.toLowerCase()) || !isUnsafeProseLink(value)))
}

/** Markdown data cannot supply a render function or a Vue built-in symbol. */
export function isAppComponent(value: unknown, insideVNode = false): boolean {
  if (typeof value === 'function') return true
  if (!value || typeof value !== 'object') return false

  const component = value as Record<string, unknown>
  if (component.__v_isVNode) return !insideVNode && (typeof component.type === 'symbol' || isAppComponent(component.type, true))

  return typeof component.render === 'function' || typeof component.ssrRender === 'function' || typeof component.setup === 'function'
}
