import type { App, ComputedRef, VNode } from 'vue'
import { computed, effectScope, getCurrentInstance } from 'vue'
import { createContext } from 'reka-ui'
import { useAppConfig } from '#imports'
import { get, isIconName, isUnsafeAs, isUnsafeIcon } from '../utils'
import { themeLevels } from '../utils/themeLevels'
import { mergeSlots } from '../utils/layoutTheme'
import { unstyledTheme } from '../utils/unstyled'
import { iconComponent } from '../utils/icon'

export type ThemeContext = {
  config?: ComputedRef<Record<string, any>>
  unstyled?: ComputedRef<boolean | undefined>
  defaults: ComputedRef<Record<string, Record<string, any> | undefined>>
}

const [_injectThemeContext, provideThemeContext] = createContext<ThemeContext>('B24Theme', 'RootContext')

/**
 * Module-level fallback so components can call `useComponentProps` outside any
 * `<B24Theme>` wrapper without crashing.
 */
export const defaultThemeContext: ThemeContext = {
  defaults: computed(() => ({}))
}

const roots = new WeakMap<App, ThemeContext>()

/** Read app settings once per Vue app, including independent Nuxt SSR requests. */
function useRootThemeContext(): ThemeContext {
  const app = getCurrentInstance()?.appContext.app
  const cached = app && roots.get(app)
  if (cached) return cached

  const settings = useAppConfig()
  const root = effectScope(true).run(() => ({
    defaults: computed(() => ({})),
    config: computed(() => settings.b24ui ?? {})
  }))!
  if (app) roots.set(app, root)
  return root
}

/** Resolve the nearest theme, including components outside B24App. */
export function injectThemeContext(fallback?: ThemeContext): ThemeContext {
  return _injectThemeContext(null) ?? fallback ?? useRootThemeContext()
}

/** Reactive view of the scoped component configuration. */
export function useThemeConfig() {
  const config = injectThemeContext().config ?? useRootThemeContext().config!
  return {
    get b24ui(): Record<string, any> {
      return config.value
    }
  }
}

/**
 * Publishes a `ThemeContext` to everything below, so `useComponentProps` in a
 * descendant resolves prop defaults from it.
 *
 * `<B24App>` and `<B24Theme>` provide contexts. This is also available to an
 * application that wants a second scope — a themed dialog, a preview pane —
 * without nesting another `<B24Theme>`. Half of the `createContext` pair whose
 * reading half is `injectThemeContext`.
 */
export { provideThemeContext }

const checked = new Set<string>()

function warnUndetected(name: string) {
  if (checked.has(name) || !document.defaultView) return
  checked.add(name)
  // Allow the watcher to refresh CSS before reporting a new component.
  const root = document.documentElement
  document.defaultView.setTimeout(() => {
    if (!root.isConnected || !root.ownerDocument.defaultView) return
    const names = root.ownerDocument.defaultView.getComputedStyle(root).getPropertyValue('--b24ui-detected').trim()
    if (!names || names.split(/\s+/).includes(name)) return
    console.warn(`[Bitrix24 UI] Add dynamically resolved components to componentDetection: ['${name[0]!.toUpperCase() + name.slice(1)}']`)
  }, 1000)
}

const propNameCache = new Map<string, [string, string]>()

function propNames(prop: string): [string, string] {
  let names = propNameCache.get(prop)
  if (!names) {
    names = [
      prop.replace(/-(\w)/g, (_, c: string) => c.toUpperCase()),
      prop.replace(/[A-Z]/g, c => `-${c.toLowerCase()}`)
    ]
    propNameCache.set(prop, names)
  }
  return names
}

/**
 * Vuetify-style detection for whether a prop was explicitly passed by the parent,
 * distinguishing "user set it" from "got the `withDefaults` fallback".
 * Checks both camelCase and kebab-case names to cover both template conventions.
 */
function propIsDefined(vnode: VNode | null | undefined, prop: string): boolean {
  if (!vnode || !vnode.props) return false
  const [camel, kebab] = propNames(prop)
  return vnode.props[camel] !== undefined
    || vnode.props[kebab] !== undefined
}

const ICON_PROP = /icon$/i

/**
 * Whether `value` must never be handed out for `prop`: an `as` that Vue would compile or render
 * as markup, or an icon (`icon`, `trailingIcon`, `selectedIcon`, …) that `isUnsafeIcon` rejects (a string that is not an Iconify name, an unsafe component object).
 */
function isUnsafeValue(prop: string, value: unknown): boolean {
  if (prop === 'as') return isUnsafeAs(value)
  return ICON_PROP.test(prop) && isUnsafeIcon(value)
}

/**
 * Object props forwarded to a Reka part (`content`, `avatar`, …) carry their own `as`.
 * Drops it when it's a component Vue would compile from a `template` string.
 */
function withoutUnsafeAs<T>(value: T): T {
  if (!value || typeof value !== 'object' || Array.isArray(value) || !isUnsafeAs((value as any).as)) return value
  return { ...value, as: undefined }
}

/**
 * The value handed out for `prop`: an Iconify name in an icon prop (`icon="i-bx24-outline-check-l"`)
 * becomes a component rendering `B24Icon`, so the string never reaches `<Component :is>`
 * (bx-shef/b24-ui#69); an object prop loses an unsafe `as`.
 */
function handOut<T>(prop: string, value: T): T {
  if (ICON_PROP.test(prop) && isIconName(value)) return iconComponent(value) as T
  return withoutUnsafeAs(value)
}

/**
 * Resolve a component's props with the priority chain:
 *   explicit prop > nearest B24Theme > app.config.b24ui.<name>.defaultVariants
 *     > scoped wildcard > app-wide defaults > withDefaults
 *
 * The returned proxy transparently reads from `props`, falling through to the
 * injected `ThemeContext` and `app.config.b24ui.<name>.defaultVariants` for
 * defaults. The component's tv() `defaultVariants` are intentionally left out
 * of the proxy fallback — they continue to drive `tv()`-internal class
 * resolution (the original semantics) without leaking into prop reads. The
 * `b24ui` and `class` props are merged (explicit classes override theme classes)
 * instead of being replaced.
 */
export function useComponentProps<T extends object>(name: string, props: T, theme?: Record<string, any>): T {
  const vm = getCurrentInstance()
  const { defaults } = injectThemeContext()
  const appConfig = useThemeConfig() as { b24ui?: Record<string, any> }
  const isNested = name.includes('.')
  if ((import.meta.dev || import.meta.env?.DEV) && import.meta.client && typeof document !== 'undefined' && theme && !isNested) warnUndetected(name)

  return new Proxy(props, {
    get(target, prop, receiver) {
      // Advertise as a Vue reactive proxy so `toRefs`, `reactiveOmit`,
      // `reactivePick`, and similar utilities don't warn when given the proxy.
      // Reads still flow through to the underlying reactive `props` object
      // returned by `defineProps`, so reactivity tracking works normally.
      if (prop === '__v_isReactive') return true
      if (prop === '__v_raw') return target

      // Vue probes internal flags (`__v_isReadonly`, `__v_isRef`, `__v_skip`, ...)
      // on reactive objects. They are never props, so answer `undefined` (what
      // the lookups below end up returning for them) without running the theme
      // and app.config lookups, which do case conversions on every read.
      if (typeof prop === 'string' && prop.startsWith('__v_')) return undefined

      const raw = Reflect.get(target, prop, receiver)
      if (typeof prop !== 'string') return raw

      // Support dotted-path names (e.g. `prose.p`, `prose.code`) so prose
      // components can pull from the same nested `ThemeContext.defaults` shape
      // that `normalizeUi` produces in `<B24Theme>`.
      const themeEntry = isNested ? get(defaults.value, name) : defaults.value[name]

      if (prop === 'b24ui') {
        let themeUi = themeEntry?.b24ui
        // Declared slots already flow through tv in scope order. Keep extra
        // slots forwarded to children (for example CheckboxGroup -> Checkbox).
        if (themeUi && theme?.slots && get(appConfig.b24ui, name)?.[themeLevels]) {
          themeUi = Object.fromEntries(Object.entries(themeUi).filter(([key]) => !Object.hasOwn(theme.slots, key)))
        }
        if (!raw && !themeUi) return raw
        return mergeSlots(name, raw && typeof raw === 'object' ? raw : undefined, themeUi)
      }

      // Like `b24ui`, `class` is merged instead of replaced so a component passing
      // its own `class` still gets the theme classes. The explicit class comes
      // last to win `twMerge`'s last-in-wins resolution.
      if (prop === 'class') {
        const themeClass = themeEntry?.class
        if (themeClass === undefined) return raw
        if (raw === undefined) return themeClass
        return [themeClass, raw]
      }

      // Never hand out an `as` component Vue would compile from a `template` string, nor an icon
      // that is an unsafe component object (`template`, `__v_raw`, forged VNode) or a string that is
      // not an Iconify name, so `:as` / `:icon` bound in untrusted markdown can't run code on render.
      // Such a value is treated as unset and falls back to the defaults below. A valid name goes out
      // as a `B24Icon` component (`handOut`), never as a string, because b24ui renders icon props
      // with `<Component :is>` (here and in `safeIcon` for icons read from items).
      const unsafe = isUnsafeValue(prop, raw)

      if (!unsafe && vm && propIsDefined(vm.vnode, prop)) return handOut(prop, raw)

      // `<UTheme :props>` and `app.config` defaults can carry untrusted data too
      // (a shared theme link), so the same check applies to them.
      const themeValue = themeEntry?.[prop]
      if (themeValue !== undefined && !isUnsafeValue(prop, themeValue)) return handOut(prop, themeValue)

      // A global `app.config.b24ui.<name>.defaultVariants` value takes priority over
      // the component's `withDefaults` fallback. This keeps `defaultVariants`
      // working uniformly for every variant, including props a component pins in
      // `withDefaults` (e.g. `orientation`, kept defined so `:data-orientation`
      // always renders a value).
      const appConfigEntry = isNested ? get(appConfig.b24ui ?? {}, name) : appConfig.b24ui?.[name]
      const appConfigValue = appConfigEntry?.defaultVariants?.[prop]
      if (appConfigValue !== undefined && !isUnsafeValue(prop, appConfigValue)) return handOut(prop, appConfigValue)

      // Only replace the standard Air defaults. A pinned component variant
      // or a different local palette must survive an application-wide change.
      if (prop === 'color' || prop === 'size') {
        const canonical = prop === 'color' ? 'air-primary' : 'md'
        if (theme?.defaultVariants?.[prop] === canonical) {
          const choices = theme.variants?.[prop]
          for (const value of [defaults.value['*']?.[prop], appConfig.b24ui?.defaultVariants?.[prop]]) {
            if (typeof value === 'string' && (!choices || Object.hasOwn(choices, value) || Object.hasOwn(appConfigEntry?.variants?.[prop] ?? {}, value))) return value
          }
        }
      }

      // Only fall back to `raw` when `withDefaults` set an explicit default for
      // this prop. Otherwise Vue's runtime would auto-cast unset Boolean props
      // to `false` (and other typed props to their normalized fallback), which
      // would override defaults baked into the underlying primitive when those
      // props are forwarded downstream.
      const propDef = (vm?.type as any)?.props?.[prop]
      if (propDef && Object.prototype.hasOwnProperty.call(propDef, 'default')) {
        if (unsafe) return typeof propDef.default === 'function' ? propDef.default(target) : propDef.default
        return handOut(prop, raw)
      }

      return undefined
    },
    // `has`, `ownKeys`, and `getOwnPropertyDescriptor` reflect the underlying
    // `defineProps` schema only — theme defaults are NOT enumerable. As a
    // result, `Object.keys(props)`, `for…in`, and `{ ...props }` see only the
    // declared prop keys, but each value lookup still flows through the proxy.
    // This is the contract our internal `useForwardProps` relies on.
    has: (t, p) => Reflect.has(t, p),
    ownKeys: t => Reflect.ownKeys(t),
    getOwnPropertyDescriptor: (t, p) => Reflect.getOwnPropertyDescriptor(t, p)
  })
}

/** Select the component theme before applying app, slot and class overrides. */
export function useComponentTheme<T extends object>(source: () => T): ComputedRef<T> {
  const scope = injectThemeContext()
  const appConfig = useThemeConfig()
  return computed(() => (scope.unstyled?.value ?? appConfig.b24ui?.unstyled) === true
    ? unstyledTheme(source())
    : source())
}
