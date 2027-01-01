import { readFile } from 'node:fs/promises'
import { fileURLToPath, pathToFileURL } from 'node:url'
import { join } from 'pathe'
import type { HookResult, ModuleDependencies, Nuxt } from '@nuxt/schema'
import type { ColorModeType, ColorModeTypeLight, ThemeDefaultVariants } from './runtime/types'
import { defu } from 'defu'
import { icons as bx24 } from '@bxshefby/icons-json'
import { createResolver, defineNuxtModule, useNuxt, addComponentsDir, addImports, addImportsDir, addPlugin, addTemplate, addPluginTemplate, findPath, hasNuxtModule, logger, resolvePath, tryResolveModule, directoryToURL, getLayerDirectories } from '@nuxt/kit'
import type { Bitrix24UIESLintOptions } from './utils/eslint'
import { registersESLintConfig } from './utils/eslint'
import { addTemplates } from './templates'
import { publicComposables } from './imports'
import { PACKAGE_NAMES } from './utils/package-names'
import { findTailwindPrefix } from './utils/tailwind'
import { defaultOptions, getDefaultConfig } from './utils/defaults'
import { generateI18nPlugin, getLocaleTags } from './utils/locales'
import type { I18nLocale } from './utils/locales'
import { getBundledIcons } from './utils/dictionary-icons'
import { name, version } from '../package.json'

export type * from './runtime/types'

export interface ModuleOptions {
  /**
   * Enable or disable `@vueuse/core` color-mode module
   * @memo We not use `@nuxtjs/color-mode`
   * @defaultValue `true`
   * @link https://bitrix24.github.io/b24ui/docs/getting-started/installation/nuxt/#colormode
   */
  colorMode?: boolean
  colorModeInitialValue?: ColorModeType
  colorModeTypeLight?: ColorModeTypeLight
  /**
   * Key to persist the data into localStorage/sessionStorage.
   * Pass `null` to disable persistence
   * @defaultValue 'vueuse-color-scheme'
   */
  colorModeStorageKey?: string | null
  /**
   * Version reported through `appConfig.version` and rendered into the
   * `<meta name="b24ui">` tag.
   * @defaultValue the installed `@bxshefby/b24ui-nuxt` version
   */
  version?: string
  /** Tailwind CSS utility prefix. Inferred from Nuxt CSS entries when omitted. */
  tailwindPrefix?: string
  /**
   * Customize how the theme is generated
   * @see https://bitrix24.github.io/b24ui/docs/getting-started/theme/design-system/
   */
  theme?: {
    /**
     * Remove all default theme classes from components, keeping only their
     * structure and the classes you supply via `class`, `b24ui` or `app.config.b24ui`.
     * @defaultValue `false`
     * @see https://bitrix24.github.io/b24ui/docs/getting-started/installation/nuxt/#themeunstyled
     */
    unstyled?: boolean

    /**
     * The default variants to use for components
     * @see https://bitrix24.github.io/b24ui/docs/getting-started/installation/nuxt/#themedefaultvariants
     */
    defaultVariants?: ThemeDefaultVariants

    /**
     * @deprecated Use tailwindPrefix
     * @see https://bitrix24.github.io/b24ui/docs/getting-started/installation/nuxt/#tailwindprefix
     * @example 'tw'
     */
    prefix?: string
  }

  /**
   * Force the import of prose components even if `@nuxtjs/mdc` or `@nuxt/content` are not installed
   * Set to `false` to skip them even when one of these modules is installed
   * @defaultValue true
   * @see https://bitrix24.github.io/b24ui/docs/getting-started/installation/nuxt/#prose
   */
  prose?: boolean

  /**
   * @deprecated Use `prose` instead
   * @see https://bitrix24.github.io/b24ui/docs/getting-started/installation/nuxt/#mdc
   */
  mdc?: boolean

  /**
   * Force the import of content & prose components (unless `prose` is `false`) even if `@nuxt/content` is not installed
   * @defaultValue false
   * @see https://bitrix24.github.io/b24ui/docs/getting-started/installation/nuxt/#content
   */
  content?: boolean

  /**
   * Add the `@bxshefby/b24ui-nuxt/eslint` config to the one `@nuxt/eslint` generates, with
   * your stylesheet as its entry point. Automatic with `@nuxt/eslint` and `eslint-plugin-better-tailwindcss`. Pass false to disable.
   * @defaultValue undefined
   * @see https://bitrix24.github.io/b24ui/docs/getting-started/integrations/eslint/nuxt/
   */
  eslint?: boolean | Partial<Bitrix24UIESLintOptions>

  /**
   * Which air design tokens (`--ui-*`, `--air-*` CSS custom properties) go into the stylesheet
   * - `'full'`: every token of the Bitrix24 Air design system, including ones no component
   *   reads (chat, left menu, `bitrix-gpt` gradients, palette)
   * - `'components'`: only the tokens the components and theme read, with the tokens those
   *   refer to — a smaller render-blocking stylesheet
   * @defaultValue `'full'`
   * @see https://bitrix24.github.io/b24ui/docs/getting-started/installation/nuxt/#tokens
   */
  tokens?: 'full' | 'components'

  /**
   * Detect used components and optionally include dynamic names. Set false for all themes.
   * @defaultValue true
   */
  componentDetection?: boolean | string[]
  /** Additional packages to scan for Bitrix24 UI components, including their built output. */
  scanPackages?: string[]
  experimental?: {
    /** @deprecated Use componentDetection */
    componentDetection?: boolean | string[]
  }
}

/**
 * Whether the nearest `eslint.config` in these directories, the one ESLint uses, already registers `eslint-plugin-better-tailwindcss` or this package's config.
 */
async function hasOwnESLintSetup(dirs: string[]) {
  for (const dir of new Set(dirs)) {
    const path = await findPath(join(dir, 'eslint.config'), { extensions: ['.js', '.mjs', '.cjs', '.ts', '.mts', '.cts'] })
    if (path) {
      const code = await readFile(path, 'utf-8')
      return PACKAGE_NAMES.some(pkg => registersESLintConfig(code, pkg))
    }
  }
  return false
}

declare module '#app' {
  interface RuntimeNuxtHooks {
    'dashboard:search:toggle': () => HookResult
    'dashboard:sidebar:toggle': () => HookResult
    'dashboard:sidebar:collapse': (value: boolean) => HookResult
  }
}

// c12 merges nullable settings before Kit installs modules. Read the same
// sources in priority order so an explicit opt-out can override a layer key.
function configuredStorageKey(nuxt: Nuxt, section: 'appConfig' | 'b24ui') {
  type ColorConfig = { colorModeStorageKey?: string | null }
  const loadOptions = nuxt.options._loadOptions as { overrides?: Partial<Record<typeof section, ColorConfig | false>> }
  const configs = [loadOptions.overrides?.[section], ...nuxt.options._layers.map(layer => layer.config[section]), nuxt.options[section]]
  for (const config of configs) {
    if (config && config.colorModeStorageKey !== undefined) return config.colorModeStorageKey
  }
}

const disabledStorage = new WeakSet<Nuxt>()

const nuxtModule = defineNuxtModule<ModuleOptions>({
  meta: {
    name,
    version,
    docs: 'https://bitrix24.github.io/b24ui/docs/getting-started/installation/nuxt/',
    configKey: 'b24ui',
    compatibility: {
      nuxt: '>=4.1.0'
    }
  },
  defaults: defaultOptions,
  async moduleDependencies(nuxt): Promise<ModuleDependencies> {
    const stylesheets = await Promise.all(nuxt.options.css.filter(entry => typeof entry === 'string').map(entry => resolvePath(entry)))
    const layer = (await findTailwindPrefix(stylesheets))?.layer
    const userUiOptions = nuxt.options.b24ui || {}
    return {
      // String icons (`icon="i-bx24-outline-check-l"`, `<B24Icon name>`) render through `@nuxt/icon`;
      // the Bitrix24 collection `bx24` comes registered (bx-shef/b24-ui#69). `defu` appends the
      // application's own `icon.customCollections` to it.
      // The whole collection is ~1.2 MB, over `@nuxt/icon`'s 256 KB client bundle limit, so it stays
      // on the server side, and the client bundle gets only the `bx24` icons the application uses:
      // `scan` finds them in its files, which keeps them working in a static build (`nuxt generate`)
      // with no icon API to ask.
      '@nuxt/icon': {
        defaults: {
          // `@nuxt/icon` writes `width: 1em; height: 1em` for every icon. Unlayered, it beats Tailwind's
          // `size-*` utilities (they live in `@layer utilities`), so `<B24Icon class="size-15">` stayed 1em.
          // Inside a layer below `utilities` the class wins again.
          cssLayer: layer ? `${layer}.components` : 'components',
          customCollections: [bx24],
          clientBundle: {
            includeCustomCollections: false,
            scan: true
          }
        }
      },
      '@nuxtjs/mdc': {
        optional: !userUiOptions.mdc,
        defaults: {
          highlight: {
            theme: {
              light: 'material-theme-lighter',
              default: 'material-theme',
              dark: 'material-theme-palenight'
            }
          },
          ...userUiOptions.prose !== false && {
            components: {
              map: {
                'accordion': 'ProseAccordion',
                'accordion-item': 'ProseAccordionItem',
                'badge': 'ProseBadge',
                'callout': 'ProseCallout',
                'card': 'ProseCard',
                'card-group': 'ProseCardGroup',
                'caution': 'ProseCaution',
                'code-collapse': 'ProseCodeCollapse',
                'code-group': 'ProseCodeGroup',
                'code-icon': 'ProseCodeIcon',
                'code-preview': 'ProseCodePreview',
                'code-tree': 'ProseCodeTree',
                'collapsible': 'ProseCollapsible',
                'field': 'ProseField',
                'field-group': 'ProseFieldGroup',
                'icon': 'ProseIcon',
                'kbd': 'ProseKbd',
                'note': 'ProseNote',
                'prompt': 'ProsePrompt',
                'steps': 'ProseSteps',
                'tabs': 'ProseTabs',
                'tabs-item': 'ProseTabsItem',
                'tip': 'ProseTip',
                'warning': 'ProseWarning'
              }
            }
          }
        }
      }
    }
  },
  async setup(options, nuxt) {
    const { resolve } = createResolver(import.meta.url)

    options.theme = options.theme || {}
    const stylesheets = await Promise.all(nuxt.options.css.filter(entry => typeof entry === 'string').map(entry => resolvePath(entry)))
    const detected = await findTailwindPrefix(stylesheets)
    const configured = options.tailwindPrefix ?? options.theme.prefix
    if (detected && configured !== undefined && configured !== (detected.prefix ?? '')) {
      logger.warn('Bitrix24 UI tailwindPrefix differs from the Tailwind CSS import in ' + detected.path)
    }
    options.tailwindPrefix = configured ?? detected?.prefix ?? undefined
    options.theme.prefix = options.tailwindPrefix

    if (disabledStorage.has(nuxt)) options.colorModeStorageKey = null
    nuxt.options.b24ui = options

    nuxt.options.alias['#b24ui'] = resolve('./runtime')

    // `defaults` already carries `version`, so defu guarantees this at runtime —
    // but `ModuleOptions.version` is optional, so the fallback is what keeps
    // `appConfig.version` typed as `string` rather than `string | undefined`.
    nuxt.options.appConfig.version = options.version ?? version
    const appConfig = nuxt.options.appConfig
    appConfig.colorMode ??= options.colorMode ?? defaultOptions.colorMode
    appConfig.colorModeInitialValue ??= options.colorModeInitialValue ?? defaultOptions.colorModeInitialValue
    appConfig.colorModeTypeLight ??= options.colorModeTypeLight ?? defaultOptions.colorModeTypeLight
    // null intentionally disables persistence.
    if (configuredStorageKey(nuxt, 'appConfig') === null) appConfig.colorModeStorageKey = null
    if (appConfig.colorModeStorageKey === undefined) {
      appConfig.colorModeStorageKey = options.colorModeStorageKey === undefined ? defaultOptions.colorModeStorageKey : options.colorModeStorageKey
    }
    nuxt.options.appConfig.b24ui = defu(nuxt.options.appConfig.b24ui || {}, getDefaultConfig(options.theme)) as typeof nuxt.options.appConfig.b24ui

    // Transpiling `reka-ui` serves its ~600 modules unbundled in dev, so only do it when the app or a layer resolves another copy
    const [uiRekaUi, ...layerRekaUis] = await Promise.all([
      tryResolveModule('reka-ui', import.meta.url),
      ...getLayerDirectories(nuxt).map(layer => tryResolveModule('reka-ui', directoryToURL(layer.root)))
    ])
    if (layerRekaUis.some(path => path && path !== uiRekaUi)) {
      nuxt.options.build.transpile.push('reka-ui')
    }

    // Isolate root node from portaled components
    nuxt.options.app.rootAttrs = nuxt.options.app.rootAttrs || {}
    nuxt.options.app.rootAttrs.class = [nuxt.options.app.rootAttrs.class, `${options.theme?.prefix ? options.theme.prefix + ':' : ''}isolate`].filter(Boolean).join(' ')

    // The default and file-type icons go into `@nuxt/icon`'s client bundle: its `scan` skips
    // `node_modules`, where our components live, and `includeCustomCollections: false` (see
    // `moduleDependencies`) keeps the rest of the collection out of it.
    nuxt.hook('icon:clientBundleIcons', (icons) => {
      for (const name of getBundledIcons()) {
        icons.add(name.replace('bx24-', 'bx24:'))
      }
    })

    nuxt.hook('vite:extend', async ({ config }) => {
      const plugin = await import('@tailwindcss/vite').then(r => r.default)
      config.plugins ||= []
      config.plugins.push(plugin())
    })
    if (nuxt.options.builder !== '@nuxt/vite-builder') {
      nuxt.options.postcss.plugins['@tailwindcss/postcss'] = {}
    }

    // Merge the file layers just as Nuxt does. A function override survives
    // defuFn's final merge with inlineConfig and can deliberately return null.
    const fileConfig = addTemplate({
      filename: 'b24ui-color-mode-config.mjs',
      write: true,
      getContents: ({ app }) => `
import { defuFn } from ${JSON.stringify(fileURLToPath(import.meta.resolve('defu')))}
${app.configs.map((id, i) => `import layer${i} from ${JSON.stringify(id)}`).join('\n')}
const layers = [${app.configs.map((_, i) => `layer${i}`).join(', ')}]
const config = defuFn(...layers)
if (layers.find(layer => layer.colorModeStorageKey !== undefined)?.colorModeStorageKey === null) {
  config.colorModeStorageKey = () => null
}
export default config
`
    })
    nuxt.hook('app:templates', (app) => {
      if (!app.configs.length) return
      app.templates = app.templates.map((template) => {
        if (template.filename !== 'app.config.mjs' || !template.getContents) return template
        const getContents = template.getContents
        return {
          ...template,
          getContents: context => getContents({ ...context, app: { ...context.app, configs: [fileConfig.dst] } })
        }
      })
    })
    addPlugin({ src: resolve('./runtime/plugins/ui-version') })
    addPlugin({ src: resolve('./runtime/plugins/platform') })

    if (hasNuxtModule('@nuxtjs/i18n')) {
      addPluginTemplate({
        filename: 'b24ui-i18n.mjs',
        dependsOn: [],
        getContents: () => {
          // Resolved by `@nuxtjs/i18n`, including layers
          const { locales } = (nuxt.options.runtimeConfig.public.i18n || {}) as { locales?: I18nLocale[] }

          return generateI18nPlugin(Array.isArray(locales) ? locales : [], getLocaleTags(resolve('./runtime/locale')), resolve('./runtime'))
        }
      })
    }

    if (options.prose !== false && (options.prose || options.mdc || options.content || hasNuxtModule('@nuxtjs/mdc') || hasNuxtModule('@nuxt/content'))) {
      addComponentsDir({
        path: resolve('./runtime/components/prose'),
        pathPrefix: false,
        prefix: 'Prose',
        // Skip the `index` barrel
        extensions: ['vue'],
        global: true
      })
    }

    if (options.content || hasNuxtModule('@nuxt/content')) {
      addComponentsDir({
        path: resolve('./runtime/components/content'),
        pathPrefix: false,
        prefix: 'B24'
      })
    }

    if (options.colorMode || hasNuxtModule('@nuxtjs/color-mode')) {
      addComponentsDir({
        path: resolve('./runtime/components/color-mode'),
        pathPrefix: false,
        prefix: 'B24'
      })
    }
    // @memo: import all time
    // Stub `useColorMode` composable used in `DashboardSearch` and `ContentSearch` components
    addImportsDir(resolve('./runtime/composables/color-mode'))

    addComponentsDir({
      path: resolve('./runtime/components'),
      pathPrefix: false,
      prefix: 'B24',
      ignore: ['color-mode/**', 'content/**', 'prose/**']
    })

    addImports(
      Object.entries(publicComposables).flatMap(([file, exports]) =>
        exports.map(name => ({ name, from: resolve(`./runtime/composables/${file}`) }))
      )
    )

    if (options.eslint !== false) {
      const eslintOptions = typeof options.eslint === 'object' ? options.eslint : {}
      const hasPlugin = hasNuxtModule('@nuxt/eslint') && !!await tryResolveModule('eslint-plugin-better-tailwindcss', directoryToURL(nuxt.options.rootDir))
      const existing = hasPlugin && await hasOwnESLintSetup([nuxt.options.rootDir, nuxt.options.workspaceDir]).catch(() => null)
      if (!hasPlugin) {
        if (options.eslint) logger.warn('Bitrix24 UI `eslint` needs the `@nuxt/eslint` module and `eslint-plugin-better-tailwindcss`.')
      } else if (existing === null) {
        if (options.eslint) logger.warn('Bitrix24 UI `eslint` is skipped because the existing ESLint configuration could not be read.')
      } else if (existing) {
        // A second instance of the plugin makes ESLint fail, so leave the app's config alone
        if (options.eslint) logger.warn('Bitrix24 UI `eslint` is skipped: your `eslint.config` already registers `eslint-plugin-better-tailwindcss` or the Bitrix24 UI config, remove it to use this config.')
      } else {
        // The stylesheet listed in `css` that imports Tailwind CSS, not the one it may delegate to
        let entryPoint = eslintOptions.entryPoint && await resolvePath(eslintOptions.entryPoint)
        for (const path of entryPoint ? [] : stylesheets) {
          if (await findTailwindPrefix([path])) {
            entryPoint = path
            break
          }
        }
        if (!entryPoint) {
          if (options.eslint) logger.warn('Bitrix24 UI `eslint` needs a stylesheet in `css` that imports Tailwind CSS.')
        } else {
          // Through the package export, `./eslint.mjs` next to `src/module.ts` doesn't exist when the module is stubbed
          const config = await tryResolveModule(`${name}/eslint`, import.meta.url) ?? resolve('./eslint.mjs')
          // Node ESM requires a file URL for Windows drive paths. The generator uses single-quoted imports.
          const from = pathToFileURL(config).href.replaceAll('\'', '%27')
          // Declared by `@nuxt/eslint`, called again on `builder:generateApp` so the order of the modules doesn't matter
          nuxt.hook('eslint:config:addons' as any, (addons: { name: string, getConfigs: () => unknown }[]) => {
            addons.push({
              name: 'b24ui',
              getConfigs: () => ({
                imports: [{ from, name: 'default', as: 'b24ui' }],
                configs: [`...b24ui(${JSON.stringify({ ...eslintOptions, entryPoint })})`]
              })
            })
          })
        }
      }
    }

    addTemplates(options, nuxt, resolve)
  }
})

// Nuxt Kit resolves module options with defu before setup; capture an explicit
// null from either public form before it can fall through to the default key.
export default Object.assign((inline: ModuleOptions = {}, nuxt = useNuxt()) => {
  const key = inline.colorModeStorageKey !== undefined ? inline.colorModeStorageKey : configuredStorageKey(nuxt, 'b24ui')
  if (key === null) disabledStorage.add(nuxt)
  return nuxtModule(inline, nuxt)
}, nuxtModule)
