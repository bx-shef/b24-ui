import { computed, isReactive, isShallow } from 'vue'
import type { ComputedRef } from 'vue'
import defu, { createDefu } from 'defu'
import { twMerge, extendTailwindMerge } from 'tailwind-merge'
import type { AppConfig } from '@nuxt/schema'
import { themeLevels } from './themeLevels'
import { isChildProp } from './childSize'
import { applyPrefixToObject } from './prefix'
import { isEmpty } from './index'
import type { ClassValue, SlotClassReplacer, TVMergeConfig, TV } from '../types/tv'
import appConfig from '#build/app.config'

/**
 * The variants engine. It covers exactly the surface our themes use, which is
 * `extend`, `base`, `slots`, `variants`, `compoundVariants` and
 * `defaultVariants`, and leaves out `compoundSlots` and the per-call config
 * argument, neither of which appears in any theme or call site.
 *
 * Class values may be a `(defaults) => classes` **replacer**, which takes the
 * place of what it receives instead of appending to it. In `app.config.b24ui` that
 * is the slot's classes from the extended theme, resolved at construction time,
 * and `variants` / `compoundVariants` still apply on top. In `:b24ui` and the
 * `class` prop it is the slot's whole resolved chain.
 *
 * Components pass the theme and optional app config separately. The public
 * one-argument extend form remains available for existing consumers.
 * - invoking allocates slot closures only, with no class resolution
 * - a slot call lazily compiles a per-slot lookup table (variant value to class
 *   for that slot, compounds pre-filtered per slot), then memoizes the resolved
 *   string by a fingerprint of the few props that can affect that slot
 *
 * The caches live on the compiled entry rather than on the invocation, so on the
 * shared entry they survive factory rebuilds and every instance of a component
 * hits the same ones.
 */

type Props = Record<string, any> | undefined

/* ------------------------------------------------------------------ *
 * class joining (clsx-style, `undefined` when there are none)
 * ------------------------------------------------------------------ */

const SPACE_REGEX = /\s+/g

function push(list: string[], input: any): void {
  if (!input && input !== 0 && input !== 0n) {
    return
  }
  if (Array.isArray(input)) {
    for (const item of input) {
      push(list, item)
    }
    return
  }
  const type = typeof input
  if (type === 'string' || type === 'number' || type === 'bigint') {
    list.push(String(input))
  } else if (type === 'object') {
    for (const key of Object.keys(input)) {
      if (input[key]) {
        list.push(key)
      }
    }
  }
}

function cx(...classes: any[]): string | undefined {
  const list: string[] = []
  for (const value of classes) {
    if (value !== null && value !== undefined) {
      push(list, value)
    }
  }
  return list.length ? list.join(' ').replace(SPACE_REGEX, ' ').trim() : undefined
}

/* ------------------------------------------------------------------ *
 * merger (`mergeConfig` to `tailwind-merge` instance, created once per config)
 * ------------------------------------------------------------------ */

type Merger = (classes: string) => string

const mergerCache = new WeakMap<TVMergeConfig, Merger | null>()

function hasDefinedKey(obj: Record<string, any> | undefined): boolean {
  for (const key in obj) {
    if (obj[key] !== undefined) {
      return true
    }
  }
  return false
}

/**
 * The `tailwind-merge` instance for a config. `app.config.b24ui.tv` is build
 * configuration: it is read once per config object, since the slot caches hold
 * merged results and would serve the previous setting anyway. Returns `null`
 * when merging is turned off (`merge: false`).
 */
function getMerger(config: TVMergeConfig | undefined): Merger | null {
  if (!config) {
    return twMerge
  }
  let merger = mergerCache.get(config)
  if (merger === undefined) {
    const mergeConfig = config.mergeConfig as Record<string, any> | undefined
    merger = config.merge === false
      ? null
      : !hasDefinedKey(mergeConfig)
          ? twMerge
          : extendTailwindMerge({
              ...mergeConfig,
              extend: {
                theme: mergeConfig!.theme,
                classGroups: mergeConfig!.classGroups,
                conflictingClassGroupModifiers: mergeConfig!.conflictingClassGroupModifiers,
                conflictingClassGroups: mergeConfig!.conflictingClassGroups,
                ...mergeConfig!.extend
              }
            } as Parameters<typeof extendTailwindMerge>[0])
    mergerCache.set(config, merger)
  }
  return merger
}

/**
 * The single seam every class string passes through.
 */
function mergeClasses(config: TVMergeConfig | undefined, ...classes: any[]): string | undefined {
  const joined = cx(...classes)
  if (!joined) {
    return joined
  }
  const merger = getMerger(config)
  return merger ? merger(joined) || undefined : joined
}

/* ------------------------------------------------------------------ *
 * replacers
 * ------------------------------------------------------------------ */

/**
 * Find a replacer in a class value. It may sit directly there or inside the array
 * a component forwards (e.g. `[props.b24ui?.base, props.class]`). Arrays are scanned
 * deeply and the **last** replacer wins, mirroring the merger's last-in-wins
 * semantics so `props.class` overrides `props.b24ui?.base`.
 */
function findReplacer(value: unknown): SlotClassReplacer | undefined {
  if (typeof value === 'function') {
    return value as SlotClassReplacer
  }
  if (Array.isArray(value)) {
    for (let i = value.length - 1; i >= 0; i--) {
      const replacer = findReplacer(value[i])
      if (replacer) {
        return replacer
      }
    }
  }
  return undefined
}

/**
 * Merge a resolved chain with the classes a caller passed. A replacer among them
 * takes the place of the chain; the plain classes passed alongside it still
 * apply on top, since `cx` drops the function itself when joining.
 */
function mergeWithOverrides(config: TVMergeConfig | undefined, parts: any[], overrides: Props): string | undefined {
  if (!overrides) {
    return mergeClasses(config, ...parts)
  }
  const classes = overrides.className === undefined ? overrides.class : [overrides.class, overrides.className]
  const replacer = findReplacer(classes)
  if (!replacer) {
    parts.push(classes)
    return mergeClasses(config, ...parts)
  }
  return mergeClasses(config, replacer(mergeClasses(config, ...parts) ?? ''), classes) ?? ''
}

/* ------------------------------------------------------------------ *
 * spec resolution
 * ------------------------------------------------------------------ */

const falsyToString = (value: any) => value === false ? 'false' : value === true ? 'true' : value === 0 ? '0' : value

function flatFilter(target: any[], value: any): void {
  if (Array.isArray(value)) {
    for (const item of value) {
      flatFilter(target, item)
    }
  } else if (value) {
    target.push(value)
  }
}

const isPlainObject = (value: any): value is Record<string, any> => typeof value === 'object' && value !== null && !Array.isArray(value)

/**
 * Merge an extended theme's variants into the extending ones, value by value.
 * Two per-slot objects merge slot by slot, two class values are joined, and a
 * class value meeting a per-slot object is read as its `base`, which is where a
 * plain value lands in a slotted theme anyway. That last case is where
 * `app.config.b24ui.<c>.variants.size.md = 'text-lg'` over a theme's
 * `{ base, label }` used to resolve to `"[object Object] text-lg"`.
 */
function mergeVariants(own: any, extended: any): any {
  const result: Record<string, any> = {}
  for (const key in own) {
    result[key] = key in extended ? mergeVariantValue(own[key], extended[key]) : own[key]
  }
  for (const key in extended) {
    if (!(key in own)) {
      result[key] = extended[key]
    }
  }
  return result
}

function mergeVariantValue(own: any, extended: any): any {
  const ownIsObject = isPlainObject(own)
  const extendedIsObject = isPlainObject(extended)
  if (ownIsObject || extendedIsObject) {
    return mergeVariants(ownIsObject ? own : { base: own }, extendedIsObject ? extended : { base: extended })
  }
  const flat: any[] = []
  flatFilter(flat, extended)
  flatFilter(flat, own)
  return flat
}

interface Layer {
  replacements?: Record<string, SlotClassReplacer>
  /** Per slot, or under `base` for a slotless theme. */
  statics?: Record<string, ClassValue>
  variants?: Record<string, Record<string, any> | undefined>
  compoundVariants?: Record<string, any>[]
}

interface Spec {
  layers: Layer[]
  config: TVMergeConfig | undefined
  base: ClassValue
  slots: Record<string, ClassValue>
  hasSlots: boolean
  variants: Record<string, Record<string, any> | undefined>
  compoundVariants: Record<string, any>[]
  defaultVariants: Record<string, any>
  /** Lazily compiled per-slot resolvers, shared across factory rebuilds. */
  compiled: Record<string, CompiledSlot | undefined>
}

/**
 * Resolve a construction-time replacer against what the extended theme
 * contributes, so it stands in for those classes instead of appending to them.
 */
function replaceClasses(config: TVMergeConfig | undefined, replacer: SlotClassReplacer, extended: ClassValue): ClassValue {
  return replacer(mergeClasses(config, extended) ?? '')
}

const EMPTY: Record<string, any> = {}

function flatten(value: any): any[] {
  const flat: any[] = []
  flatFilter(flat, value)
  return flat
}

/**
 * A plain copy of class data. Slots compile lazily, and the overrides are a
 * reactive object Nuxt mutates in place, so a spec that kept references would
 * compile whatever they hold by then under the key of what they held before.
 */
function snapshot<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map(snapshot) as T
  }
  if (isPlainObject(value)) {
    const copy: Record<string, any> = Object.create(null)
    for (const key in value) {
      copy[key] = snapshot(value[key])
    }
    return copy as T
  }
  return value
}

// Public metadata flattens classes. Keep the original precedence for extend chains.
const builtSpecs = new WeakMap<TVComponent, Spec>()

function resolveSpec(options: Record<string, any>, config: TVMergeConfig | undefined): Spec {
  const extend = options.extend ?? options
  const parent = builtSpecs.get(extend)
  if (parent && Object.keys(options).length === 1) return parent
  options = options.extend
    ? {
        extend,
        slots: snapshot(options.slots),
        replacements: options.replacements,
        base: snapshot(options.base),
        variants: snapshot(options.variants),
        compoundVariants: snapshot(options.compoundVariants),
        defaultVariants: snapshot(options.defaultVariants)
      }
    : {}
  const ownVariants = options.variants ?? {}
  const ownCompound = options.compoundVariants ?? []
  const ownDefaults = options.defaultVariants ?? {}

  const variants = isEmpty(extend?.variants) ? ownVariants : mergeVariants(ownVariants, extend.variants)
  const defaultVariants = isEmpty(extend?.defaultVariants) ? ownDefaults : { ...extend.defaultVariants, ...ownDefaults }

  let compoundVariants = ownCompound
  if (!isEmpty(extend?.compoundVariants)) {
    const flat: any[] = []
    flatFilter(flat, extend.compoundVariants)
    flatFilter(flat, ownCompound)
    compoundVariants = flat
  }

  const extendSlots: Record<string, any> = extend?.slots ?? {}
  const isExtendedSlotsEmpty = isEmpty(extendSlots)

  // What the extended theme contributes to a slot. A slotless extended theme
  // contributes its top-level `base` to the `base` slot, which is how a user
  // adds slots on top of a theme that only has a `base`.
  const extended = (key: string) => {
    if (key !== 'base') return extendSlots[key]
    if (isExtendedSlotsEmpty) return extend.base
    return parent ? extendSlots.base : cx(extend.base, extendSlots.base)
  }

  const baseReplaced = typeof options.base === 'function'
  const ownBase = baseReplaced ? replaceClasses(config, options.base, extended('base')) : options.base

  const rawSlots: Record<string, any> = options.slots ?? {}
  let ownSlots = rawSlots
  for (const key in rawSlots) {
    if (typeof rawSlots[key] !== 'function') {
      continue
    }
    if (ownSlots === rawSlots) {
      ownSlots = { ...rawSlots }
    }
    ownSlots[key] = replaceClasses(config, rawSlots[key], extended(key))
  }

  const base = baseReplaced || !extend?.base ? ownBase : cx(extend.base, ownBase)

  const hasSlots = !isExtendedSlotsEmpty || !isEmpty(ownSlots)
  const slotKeys = hasSlots ? [...new Set(['base', ...Object.keys(extendSlots), ...Object.keys(ownSlots)])] : []

  // A replacer's result stands in for the theme's classes, beneath the
  // variants. Plain classes set beside it (`base` next to a `slots.base`
  // replacer) are overrides like any other and go on top.
  const themeStatics: Record<string, ClassValue> = {}
  const ownStatics: Record<string, ClassValue> = {}
  for (const key of hasSlots ? slotKeys : ['base']) {
    const slotReplaced = typeof rawSlots[key] === 'function'
    const slotClasses = key === 'base' && !hasSlots ? undefined : ownSlots[key]
    if (key === 'base') {
      themeStatics[key] = baseReplaced || slotReplaced ? cx(baseReplaced && ownBase, slotReplaced && slotClasses) : extended(key)
      ownStatics[key] = cx(!baseReplaced && ownBase, !slotReplaced && slotClasses)
    } else {
      themeStatics[key] = slotReplaced ? slotClasses : extended(key)
      ownStatics[key] = slotReplaced ? undefined : slotClasses
    }
  }

  const layers: Layer[] = parent ? [...parent.layers] : [{ statics: themeStatics, variants: extend.variants }]
  if (parent) {
    // A replacer substitutes inherited statics once, leaving variants intact.
    const replaced = (hasSlots ? slotKeys : ['base']).filter(key => (key === 'base' && baseReplaced) || typeof rawSlots[key] === 'function')
    if (replaced.length) {
      for (const [index, layer] of layers.entries()) {
        if (!layer.statics) continue
        const statics = { ...layer.statics }
        for (const key of replaced) statics[key] = index === 0 ? themeStatics[key] : undefined
        layers[index] = { ...layer, statics }
      }
    }
  }
  if (hasDefinedKey(options.variants)) {
    layers.push({ variants: options.variants })
  }
  if (!parent) layers.push({ compoundVariants: flatten(extend.compoundVariants) })
  if (options.extend) {
    layers.push({ replacements: options.replacements, statics: ownStatics, compoundVariants: flatten(options.compoundVariants) })
  }

  // Flatten only for the public metadata used by legacy extend chains.
  const slots: Record<string, ClassValue> = {}
  for (const key of slotKeys) {
    slots[key] = cx(themeStatics[key], ownStatics[key])
  }

  return {
    config,
    base,
    slots,
    hasSlots: !isEmpty(slots),
    variants,
    layers,
    compoundVariants,
    defaultVariants,
    compiled: Object.create(null)
  }
}

/* ------------------------------------------------------------------ *
 * per-slot compilation
 * ------------------------------------------------------------------ */

interface CompiledVariant {
  key: string
  /** Variant value key to pre-joined class string for this slot. */
  table: Record<string, string | undefined>
  defaultValue: any
}

interface CompiledCompound {
  keys: string[]
  values: any[]
  cls: string
}

interface CompiledLayer {
  replace?: SlotClassReplacer
  static: ClassValue
  variants: CompiledVariant[]
  compounds: CompiledCompound[]
}

interface CompiledSlot {
  dynamic: boolean
  layers: CompiledLayer[]
  /** Every prop key that can change this slot's output, the memo key domain. */
  relevantKeys: string[]
  cache: SlotCache
}

/**
 * The class a variant value or compound contributes to one slot: objects are
 * indexed by slot, anything else applies to `base`.
 */
function classForSlot(value: any, slotKey: string): any {
  if (isPlainObject(value)) {
    return value[slotKey]
  }
  return slotKey === 'base' ? value : undefined
}

function compileLayer(layer: Layer, defaultVariants: Record<string, any>, slotKey: string, relevant: Set<string>): CompiledLayer {
  const variants: CompiledVariant[] = []
  const groups = layer.variants ?? EMPTY
  for (const key in groups) {
    const group = groups[key]
    if (!group || isEmpty(group)) {
      continue
    }
    const table: Record<string, string | undefined> = Object.create(null)
    let hasAny = false
    for (const valueKey in group) {
      const cls = cx(classForSlot(group[valueKey], slotKey))
      if (cls) {
        table[valueKey] = cls
        hasAny = true
      }
    }
    // A variant with nothing to contribute to this slot can't change its output,
    // so it stays out of both the resolve path and the cache key.
    if (hasAny) {
      relevant.add(key)
      variants.push({ key, table, defaultValue: defaultVariants[key] })
    }
  }

  const compounds: CompiledCompound[] = []
  for (const compound of layer.compoundVariants ?? []) {
    const cls = cx(classForSlot(compound.class, slotKey), classForSlot(compound.className, slotKey))
    if (!cls) {
      continue
    }
    const keys: string[] = []
    const values: any[] = []
    for (const key in compound) {
      if (key !== 'class' && key !== 'className') {
        keys.push(key)
        values.push(compound[key])
        relevant.add(key)
      }
    }
    compounds.push({ keys, values, cls })
  }

  return { replace: layer.replacements?.[slotKey], static: layer.statics?.[slotKey], variants, compounds }
}

function compileSlot(spec: Spec, slotKey: string): CompiledSlot {
  const relevant = new Set<string>()
  const layers = spec.layers.map(layer => compileLayer(layer, spec.defaultVariants, slotKey, relevant))
  return {
    layers,
    dynamic: layers.some(layer => !!layer.replace),
    relevantKeys: [...relevant],
    cache: new SlotCache()
  }
}

/* ------------------------------------------------------------------ *
 * slot resolution
 * ------------------------------------------------------------------ */

const isNullishOrFalse = (value: any) => value === null || value === undefined || value === false

// Object keys become strings in generated Nuxt and Vue modules. Match only
// the canonical string form so '02', null and false stay distinct from 2 or 0.
function sameVariant(a: unknown, b: unknown) {
  return a === b || (typeof a === 'number' && Number.isFinite(a) && String(a) === b)
    || (typeof b === 'number' && Number.isFinite(b) && String(b) === a)
}

/**
 * Slot props are read with `in`, so an inherited enumerable key counts, the same
 * way the variant lookup below reads it through `slotProps[key]`.
 */
function matchesCompound(compound: CompiledCompound, defaults: Record<string, any>, props: Props, slotProps: Props): boolean {
  for (let i = 0; i < compound.keys.length; i++) {
    const key = compound.keys[i]!
    const expected = compound.values[i]
    // Raw spread order: defaults < props (`undefined` dropped) < slotProps
    // (`undefined` kept).
    let actual
    if (slotProps && key in slotProps) {
      actual = slotProps[key]
    } else if (props && props[key] !== undefined) {
      actual = props[key]
    } else {
      actual = defaults[key]
    }
    if (Array.isArray(expected)) {
      if (!expected.includes(actual) && !expected.some(value => sameVariant(value, actual))) {
        return false
      }
    } else {
      // `null`, `undefined` and `false` are equivalent on both sides.
      if (isNullishOrFalse(expected) && isNullishOrFalse(actual)) {
        continue
      }
      if (!sameVariant(actual, expected)) {
        return false
      }
    }
  }
  return true
}

function variantClass(variant: CompiledVariant, props: Props, slotProps: Props): string | undefined {
  const prop = slotProps?.[variant.key] ?? props?.[variant.key]
  if (prop === null) {
    return undefined
  }
  const key = falsyToString(prop) ?? falsyToString(variant.defaultValue)
  return variant.table[(key || 'false') as string]
}

/**
 * Resolve one slot: its own classes, the variants that match, the compounds that
 * match, then whatever the caller passed.
 */
function resolveSlot(spec: Spec, compiled: CompiledSlot, props: Props, slotProps: Props, slotKey: string): string | undefined {
  const parts: any[] = []
  for (const layer of compiled.layers) {
    if (layer.replace) {
      const replacement = replaceClasses(spec.config, layer.replace, parts)
      parts.length = 0
      parts.push(replacement)
    }
    parts.push(layer.static)
    for (const variant of layer.variants) {
      const cls = variantClass(variant, props, slotProps)
      if (cls) {
        parts.push(cls)
      }
    }
    for (const compound of layer.compounds) {
      if (matchesCompound(compound, spec.defaultVariants, props, slotProps)) {
        parts.push(compound.cls)
      }
    }
  }
  const value = mergeWithOverrides(spec.config, parts, slotProps)
  return value && isChildProp(slotKey) ? value.trim().split(/\s+/).pop() : value
}

/* ------------------------------------------------------------------ *
 * memoization (fingerprint over the slot's relevant keys + class overrides)
 * ------------------------------------------------------------------ */

const BAIL = Symbol('bail')

/**
 * Every value is encoded so that no two inputs share a key: strings carry their
 * length, so a `;`, `,` or `"` inside an arbitrary value (`font-[a,"b"]`) can't
 * read as a separator.
 */
function serialize(value: any): string | typeof BAIL {
  if (value === undefined) {
    return 'u'
  }
  if (value === null) {
    return 'n'
  }
  switch (typeof value) {
    case 'string': return '$' + value.length + ':' + value
    case 'boolean': return value ? 't' : 'f'
    case 'number': return Number.isFinite(value) ? '#' + value : BAIL
    default: return BAIL
  }
}

/**
 * `class` values, where flat-ish arrays of primitives are allowed.
 * A replacer is a function, so it bails here and never reaches the cache.
 */
function serializeClass(value: any, depth = 0): string | typeof BAIL {
  if (Array.isArray(value)) {
    if (depth >= 4) {
      return BAIL
    }
    let out = '['
    for (const item of value) {
      const part = serializeClass(item, depth + 1)
      if (part === BAIL) {
        return BAIL
      }
      out += part + ','
    }
    return out + ']'
  }
  return serialize(value)
}

function fingerprint(compiled: CompiledSlot, props: Props, slotProps: Props): string | typeof BAIL {
  let out = ''
  for (const key of compiled.relevantKeys) {
    // A nullish slot prop falls through to the invocation prop in the variant
    // lookup (`??`) but still counts as set for compound matching (`in`), so the
    // key records the value the lookup will see plus a marker for the other
    // view, which one since an array expectation tells `null` from `undefined`.
    const inSlot = slotProps != null && key in slotProps
    const slotValue = inSlot ? slotProps![key] : undefined
    const fallsThrough = slotValue == null
    const part = serialize(fallsThrough ? props?.[key] : slotValue)
    if (part === BAIL) {
      return BAIL
    }
    out += part + (inSlot && fallsThrough ? (slotValue === null ? '!n' : '!u') : '') + ';'
  }
  if (slotProps) {
    if (slotProps.className !== undefined) return BAIL
    const cls = serializeClass(slotProps.class)
    if (cls === BAIL) {
      return BAIL
    }
    out += '|' + cls
  }
  return out
}

const CACHE_LIMIT = 256

/**
 * Two generations: when the current one fills up it becomes the previous one
 * instead of being cleared, and a hit there is promoted. Entries used within the
 * last generation survive, so a Table with per-row classes degrades its own hit
 * rate without wiping the static entries every other instance of that component
 * is hitting. The cache is shared for the process, so that containment matters.
 */
class SlotCache {
  private current = new Map<string, string | undefined>()
  private previous: Map<string, string | undefined> | undefined

  /** Returns `BAIL` on a miss, since `undefined` is a real cached result. */
  get(key: string): string | undefined | typeof BAIL {
    const current = this.current
    const hit = current.get(key)
    if (hit !== undefined || current.has(key)) {
      return hit
    }
    const previous = this.previous
    if (previous) {
      const old = previous.get(key)
      if (old !== undefined || previous.has(key)) {
        previous.delete(key)
        this.set(key, old)
        return old
      }
    }
    return BAIL
  }

  set(key: string, value: string | undefined): void {
    if (this.current.size >= CACHE_LIMIT) {
      this.previous = this.current
      this.current = new Map()
    }
    this.current.set(key, value)
  }
}

function resolveSlotCached(spec: Spec, slotKey: string, props: Props, slotProps: Props): string | undefined {
  const compiled = (spec.compiled[slotKey] ??= compileSlot(spec, slotKey))
  const key = compiled.dynamic ? BAIL : fingerprint(compiled, props, slotProps)
  if (key === BAIL) {
    return resolveSlot(spec, compiled, props, slotProps, slotKey)
  }
  let result = compiled.cache.get(key)
  if (result === BAIL) {
    result = resolveSlot(spec, compiled, props, slotProps, slotKey)
    compiled.cache.set(key, result)
  }
  return result
}

/* ------------------------------------------------------------------ *
 * factory
 * ------------------------------------------------------------------ */

interface TVComponent {
  (props?: Record<string, any>): any
  base: ClassValue
  slots: Record<string, ClassValue>
  variants: Record<string, Record<string, any> | undefined>
  defaultVariants: Record<string, any>
  compoundVariants: Record<string, any>[]
}

/**
 * Compiled entries for the dominant `tv({ extend: theme })` call shape, keyed by
 * theme identity so every rebuild and every instance reuses one spec.
 */
const themeSpecs = new WeakMap<object, Spec>()

function onlyExtend(options: Record<string, any>): boolean {
  for (const key in options) {
    if (key !== 'extend') {
      return false
    }
  }
  return typeof options.extend === 'object' && options.extend !== null
}

function createTV(config?: TVMergeConfig) {
  return function tv(options: Record<string, any> = {}): TVComponent {
    let spec: Spec | undefined
    if (onlyExtend(options)) {
      spec = themeSpecs.get(options.extend)
      if (!spec) {
        spec = resolveSpec(options, config)
        themeSpecs.set(options.extend, spec)
      }
    } else {
      spec = resolveSpec(options, config)
    }
    const resolved = spec

    const warned = import.meta.dev || import.meta.env?.DEV ? new Set<string>() : undefined
    const results = new Map<string, Record<string, (slotProps?: Record<string, any>) => string | undefined>>()
    const component = ((props?: Record<string, any>) => {
      if (warned) warnUnknownVariants(resolved.variants, props, warned)
      if (!resolved.hasSlots) {
        // A slotless theme resolves as one implicit `base` slot. `class` travels
        // as a slot prop so the other invocation props keep props-only resolution.
        const overrides = props && (props.class !== undefined || props.className !== undefined) ? props : undefined
        return resolveSlotCached(resolved, 'base', props, overrides)
      }

      const key = props && memoKey(props)
      if (key !== undefined) {
        const hit = results.get(key)
        if (hit) return hit
        props = JSON.parse(key)
      }
      const fns: Record<string, (slotProps?: Record<string, any>) => string | undefined> = {}
      for (const slotKey in resolved.slots) {
        fns[slotKey] = slotProps => resolveSlotCached(resolved, slotKey, props, slotProps)
      }
      if (key !== undefined) {
        if (results.size >= 500) results.clear()
        results.set(key, fns)
      }
      return fns
    }) as TVComponent

    // Metadata reads, which is what `extend: tv(theme)` resolves against.
    component.base = resolved.base
    component.slots = resolved.slots
    component.variants = resolved.variants
    component.defaultVariants = resolved.defaultVariants
    component.compoundVariants = resolved.compoundVariants
    builtSpecs.set(component, resolved)

    return component
  }
}

/**
 * @see src/runtime/air-design-tokens/008_ui_global.css
 */
const airMergeConfig = {
  theme: {},
  classGroups: {
    'b24-context': [
      'light', 'dark',
      'edge-light', 'edge-dark',
      'inherit', 'base-mode'
    ],
    'b24-colors': [
      // primary ////
      'style-filled', 'style-filled-inverted',
      'style-filled-success', 'style-filled-success-inverted',
      'style-filled-alert', 'style-filled-alert-inverted',
      'style-filled-copilot', 'style-filled-alert-inverted',
      'style-filled-warning', 'style-filled-warning-inverted',
      'style-filled-no-accent', 'style-filled-no-accent-inverted',
      // secondary ////
      'style-tinted',
      'style-tinted-alert',
      'style-outline', 'style-outline-accent-1', 'style-outline-accent-2',
      'style-outline-no-accent', 'style-tinted-no-accent-1',
      // tertiary ////
      'style-plain',
      'style-plain-accent', 'style-plain-no-accent',
      // custom ////
      'style-selection', 'style-filled-boost',
      // old ////
      'style-old-default', 'style-old-danger', 'style-old-success',
      'style-old-warning', 'style-old-primary', 'style-old-secondary',
      'style-old-collab', 'style-old-ai'
    ],
    'b24-bg': [
      // @deprecate This rule (style-blurred-bg) is deprecated and will be removed in version `3.0.0`
      'style-blurred-bg', 'style-blurred-bg-input', 'style-transparent-bg'
    ]
  },
  conflictingClassGroups: {
    'b24-context': ['b24-context'],
    'b24-colors': ['b24-colors'],
    'b24-bg': ['b24-bg']
  }
}

/**
 * Built components keyed by the `extend` theme object, then by the serialized
 * rest of the config, so a changed `app.config` or a reloaded theme rebuilds.
 */
const componentCache = /* @__PURE__ */ new WeakMap<object, Map<string, any>>()

const unmemoizable = Symbol('unmemoizable')

/**
 * Serializes everything but `extend`, or returns `undefined` when the config
 * holds a value the key could not distinguish (functions, non-plain objects,
 * `toJSON`, non-finite numbers, cycles, ...).
 */
function componentCacheKey(componentConfig: any, tracked = false): string | undefined {
  try {
    return JSON.stringify(componentConfig, function (k, value) {
      if (this === componentConfig && k === 'extend') {
        return undefined
      }
      // Accessors may read external state Vue cannot track.
      if (tracked && Object.getOwnPropertyDescriptor(this, k)?.get) throw unmemoizable
      // A raw subtree can change without invalidating the computed key.
      if (tracked && value && typeof value === 'object' && (!isReactive(value) || isShallow(value))) {
        throw unmemoizable
      }
      // Differs only when `toJSON` replaced the value `tv` reads.
      if (this[k] !== value) {
        throw unmemoizable
      }
      if (value === undefined) {
        // An explicit `undefined` overrides the theme value (e.g. a default variant).
        return '\0undefined'
      }
      const type = typeof value
      if ((type === 'string' && value.startsWith('\0')) || type === 'function' || type === 'symbol' || type === 'bigint' || (type === 'number' && !Number.isFinite(value))) {
        throw unmemoizable
      }
      if (type === 'object' && value && !Array.isArray(value)) {
        const proto = Object.getPrototypeOf(value)
        if (proto !== Object.prototype && proto !== null) {
          throw unmemoizable
        }
      }
      return value
    })
  } catch {
    return undefined
  }
}

// The outer cache is already keyed by the theme. Track the original Vue
// proxy, never the plain object created by spreading overrides into the theme.
const reactiveKeys = new WeakMap<object, ComputedRef<string | undefined>>()

function overrideKey(overrides: object) {
  let key = reactiveKeys.get(overrides)
  if (!key) {
    key = computed(() => componentCacheKey(overrides, true))
    reactiveKeys.set(overrides, key)
  }
  return key.value
}

function isMemoizable(value: unknown, depth = 0): boolean {
  if (value === undefined || value === null) {
    return true
  }
  const type = typeof value
  if (type === 'string' || type === 'boolean') {
    return true
  }
  // `JSON.stringify` turns NaN/Infinity into `null`, colliding with real `null`
  // keys that tv resolves differently (default variant vs `key || "false"` lookup).
  if (type === 'number') {
    return Number.isFinite(value)
  }
  if (Array.isArray(value)) {
    // Stop a few levels down rather than recurse without bound: a cyclic array
    // reaching a variant would blow the stack, where tv itself resolves it. The
    // arrays components pass (`[props.b24ui?.td, ...]`) are one or two deep.
    if (depth >= 4) {
      return false
    }
    for (const item of value) {
      if (!isMemoizable(item, depth + 1)) {
        return false
      }
    }
    return true
  }
  return false
}

function memoKey(slotProps: Record<string, any>): string | undefined {
  // Only plain objects: an exotic prototype could carry inherited enumerable
  // props that tv would read but `JSON.stringify` would drop from the key,
  // making two different inputs share one cache entry.
  const proto = Object.getPrototypeOf(slotProps)
  if (proto !== Object.prototype && proto !== null) {
    return undefined
  }

  // `Object.keys` matches exactly what `JSON.stringify` serializes (own
  // enumerable keys), so everything the key omits is also never inspected here.
  // Non-enumerable own props are read by tv but missing from the key.
  const keys = Object.keys(slotProps)
  if (keys.length !== Object.getOwnPropertyNames(slotProps).length) {
    return undefined
  }
  for (const key of keys) {
    if (!isMemoizable(slotProps[key])) {
      return undefined
    }
  }
  // `JSON.stringify` drops `undefined`-valued keys, matching tv's semantics
  // (an undefined variant is the same as an absent one).
  return JSON.stringify(slotProps)
}

function warnUnknownVariants(
  variants: Record<string, Record<string, unknown> | undefined>,
  props: Record<string, unknown> | undefined,
  warned: Set<string>
) {
  for (const field of ['color', 'variant'] as const) {
    const choices = variants[field]
    const value = props?.[field]
    if (!choices || typeof value !== 'string' || value === '' || Object.hasOwn(choices, value)) continue

    const key = `${field}:${value}`
    if (warned.has(key) || warned.size >= 20) continue

    warned.add(key)
    console.warn(`[B24 UI] Unknown ${field} ${JSON.stringify(value)}. Available values: ${Object.keys(choices).join(', ')}.`)
  }
}

const appConfigTv = appConfig as AppConfig & { b24ui: { tv: TVMergeConfig, prefix?: string } }
const prefix = appConfigTv.b24ui?.prefix
const settings = appConfigTv.b24ui?.tv
// Resolve nested and flat keys within each spelling before applying the
// newer spelling. A group is atomic, unrelated groups are inherited.
const mergeSettings = createDefu((target, key, value) => {
  if (Array.isArray(value)) return Reflect.set(target, key, value)
})

function normalizeSettings(options: TVMergeConfig['mergeConfig'] = {}) {
  const { extend, theme, classGroups, conflictingClassGroups, conflictingClassGroupModifiers, ...rest } = options
  return {
    ...rest,
    extend: mergeSettings(extend ?? {}, { theme, classGroups, conflictingClassGroups, conflictingClassGroupModifiers })
  }
}

const custom = mergeSettings(normalizeSettings(settings?.mergeConfig), normalizeSettings(settings?.twMergeConfig))
const cacheSize = [settings?.cacheSize, custom.cacheSize].find(value => Number.isSafeInteger(value) && value! >= 0)
const compileComponent = createTV({
  merge: settings?.merge ?? settings?.twMerge,
  mergeConfig: {
    ...custom,
    prefix: settings?.prefix ?? custom.prefix ?? prefix,
    cacheSize,
    // Append Air groups even when the application extends a built-in group.
    extend: defu(custom.extend, airMergeConfig) as NonNullable<TVMergeConfig['mergeConfig']>['extend']
  }
})

// Prefix only on a component cache miss. Never cache a separate copy of a
// mutable source theme, and leave application overrides as written.
function createComponent(config?: Record<string, any>) {
  if (!prefix || !config) return compileComponent(config)
  if (!config.extend) return compileComponent(applyPrefixToObject(config, prefix))
  if (typeof config.extend !== 'object') return compileComponent(config)
  return compileComponent({ ...config, extend: applyPrefixToObject(config.extend, prefix) })
}

/** Build a component class resolver from an Air theme and optional app.config.b24ui overrides. */
export const tv = (function (theme?: Record<string, any>, overrides?: Record<string, unknown> | null) {
  const separate = arguments.length > 1
  if (separate && overrides && Object.hasOwn(overrides, themeLevels)) {
    const { [themeLevels]: levels, ...app } = overrides as Record<string, unknown> & { [themeLevels]: Record<string, any>[] }
    let current = createComponent({ ...app, extend: theme })
    for (const level of levels) {
      if (level.slots) {
        // Scope functions replace the entire resolved chain at this level,
        // including active variants and compounds. They can read reactive state.
        const slots = { ...level.slots }
        const replacements = Object.create(null)
        for (const key of Object.keys(slots)) {
          if (typeof slots[key] !== 'function') continue
          replacements[key] = slots[key]
          slots[key] = ''
        }
        current = compileComponent({ extend: current, slots, replacements })
      }
      if (level.variants) current = compileComponent({ extend: current, variants: level.variants })
    }
    return current
  }
  const componentConfig = separate ? { ...overrides, extend: theme } : theme
  const extend = componentConfig?.extend
  if (!extend || typeof extend !== 'object' || (prefix && isReactive(extend))) return createComponent(componentConfig)
  const key = separate && overrides && isReactive(overrides)
    ? overrideKey(overrides)
    : componentCacheKey(componentConfig)
  if (key === undefined) {
    return createComponent(componentConfig)
  }

  let cache = componentCache.get(extend)
  if (!cache) {
    cache = new Map()
    componentCache.set(extend, cache)
  }

  let component = cache.get(key)
  if (component === undefined) {
    if (cache.size >= 500) {
      cache.clear()
    }
    component = createComponent(componentConfig)
    cache.set(key, component)
  }
  return component
}) as unknown as TV
