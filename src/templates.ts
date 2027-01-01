import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { join } from 'pathe'
import { camelCase, kebabCase } from 'scule'
import { genExport } from 'knitwork'
// import colors from 'tailwindcss/colors'
import { addTemplate, addTypeTemplate, hasNuxtModule, logger, getLayerDirectories } from '@nuxt/kit'
import type { Nuxt, NuxtApp, NuxtPage, NuxtTemplate, NuxtTypeTemplate } from '@nuxt/schema'
import type { Resolver } from '@nuxt/kit'
import type { ModuleOptions } from './module'
import { applyDefaultVariants, applyPrefixToObject, applyUnstyled, getThemeClasses } from './utils/theme'
import { COMPONENT_DETECTION_EXTENSIONS, componentDetection, detectUsedComponents, resolveExtraScanDirs } from './utils/components'
import * as theme from './runtime/theme'
import * as themeProse from './runtime/theme/prose'
import * as themeContent from './runtime/theme/content'

// The classes components pass to `usePrefix`, which only adds the prefix at
// runtime, so Tailwind never sees them prefixed
export const prefixedClasses = ['absolute', 'dark:block', 'dark:hidden', 'dark:inline-block', 'focus:outline-none', 'hidden', 'in-[.ui-macos]:hidden', 'in-[.ui-macos]:inline', 'inset-0', 'lg:block', 'lg:flex', 'lg:hidden', 'peer', 'sm:block', 'sr-only']

/**
 * Name of the generated CSS template. The registration site and the tests read
 * it from here: upstream nuxt/ui's `ui.css` is not ours, and a second literal
 * spelling of the name is how the two halves of a feature drifted apart before.
 */
export const CSS_TEMPLATE_FILENAME = 'b24ui.css'
export const BASE_TEMPLATE_FILENAME = 'b24ui-base.css'

/**
 * Name of the generated template the library stylesheet imports the air design
 * tokens through (`@import '#build/b24ui-tokens.css'` in `runtime/sources.css`).
 * It points at the full set or, with `tokens: 'components'`, at the reduced one
 * (`air-design-tokens/reduced/`, built by `scripts/air-tokens-components.mjs`).
 */
export const TOKENS_TEMPLATE_FILENAME = 'b24ui-tokens.css'

/**
 * The stylesheet `#build/b24ui-tokens.css` imports for a `tokens` option value,
 * relative to the runtime directory.
 */
export function tokensEntry(tokens: ModuleOptions['tokens']): string {
  return tokens === 'components'
    ? 'air-design-tokens/reduced/index.css'
    : 'air-design-tokens/index.css'
}

/** Source files whose contents can change which components are detected as used. */
export const COMPONENT_DETECTION_WATCH_RE = new RegExp(`\\.(?:${COMPONENT_DETECTION_EXTENSIONS.join('|')})$`)

/**
 * Builds every template this module registers — per-component themes, the
 * generated CSS, and the app-config type declarations.
 *
 * Used to take a `uiConfig` argument that nothing in the body ever read, passed
 * from both call sites. It was not a wiring gap: `app.config.b24ui` reaches the
 * runtime through `#build/app.config` (see plugins/app-config.ts) and is applied
 * by the `tv` wrapper, not by template generation. Dropped rather than wired up,
 * so the signature stops implying an override path that isn't there.
 */
export function getTemplates(options: ModuleOptions, nuxt?: Nuxt, resolve?: Resolver['resolve'], vue?: { detectedComponents?: Set<string>, dev?: boolean, runtimeDir?: string }) {
  const templates: NuxtTemplate[] = []

  let hasProse = false
  let hasContent = false
  let externalFiles = new Set<string>()
  let previousDetectedComponents: Set<string> | undefined

  const isDev = process.argv.includes('--uiDev')
  const runtimeDir = resolve ? resolve('./runtime') : vue?.runtimeDir
  const themeDir = runtimeDir && join(runtimeDir, 'theme')
  // A build-time transformation needs its own scan target. In particular,
  // scanning the whole package would defeat component detection and unstyled.
  const detection = componentDetection(options)
  const packageDirs = detection && nuxt ? resolveExtraScanDirs(nuxt.options.rootDir, options.scanPackages) : []
  // Nuxt's watcher only sees its own layers unless a workspace is registered.
  if (nuxt?.options.dev) {
    for (const dir of packageDirs) {
      if (!dir.includes('/node_modules/') && !nuxt.options.watch.includes(dir)) nuxt.options.watch.push(dir)
    }
  }
  const staticThemes = !options.theme?.unstyled
    && !(options.tailwindPrefix ?? options.theme?.prefix) && !options.theme?.defaultVariants?.color && !options.theme?.defaultVariants?.size

  function writeThemeTemplate(theme: Record<string, any>, path?: string) {
    for (const component in theme) {
      templates.push({
        filename: `b24ui/${path ? path + '/' : ''}${kebabCase(component)}.ts`,
        write: true,
        // Built from the module options alone, so Nuxt can skip it when a file is edited
        dependsOn: [],
        getContents: async () => {
          const template = (theme as any)[component]
          // Keep the public #build paths. Air's factory themes still need
          // materialization to preserve their merged slot and variant types.
          if (staticThemes && themeDir && typeof template !== 'function') {
            return `export { default } from ${JSON.stringify(join(themeDir, path ?? '', kebabCase(component)))}\n`
          }
          let result = typeof template === 'function' ? template(options) : template

          // Override default variants from nuxt.config.ts
          result = applyDefaultVariants(result, options.theme?.defaultVariants)
          // Strip default theme classes if `unstyled` is enabled
          result = applyUnstyled(result, options.theme?.unstyled)
          // Apply Tailwind prefix if configured
          result = applyPrefixToObject(result, options.tailwindPrefix ?? options.theme?.prefix)

          const variants = Object.entries(result.variants || {})
            .filter(([_, values]) => {
              const keys = Object.keys(values as Record<string, unknown>)
              return keys.some(key => key !== 'true' && key !== 'false')
            })
            .map(([key]) => key)

          let json = JSON.stringify(result, null, 2)

          for (const variant of variants) {
            json = json.replace(new RegExp(`("${variant}": "[^"]+")`, 'g'), `$1 as typeof ${variant}[number]`)
            json = json.replace(new RegExp(`("${variant}": \\[\\s*)((?:"[^"]+",?\\s*)+)(\\])`, 'g'), (_, before, match, after) => {
              const replaced = match.replace(/("[^"]+")/g, `$1 as typeof ${variant}[number]`)
              return `${before}${replaced}${after}`
            })
          }

          function generateVariantDeclarations(variants: string[]) {
            return variants.filter(variant => json.includes(`as typeof ${variant}`)).map((variant) => {
              const keys = Object.keys(result.variants[variant])
              return `const ${variant} = ${JSON.stringify(keys, null, 2)} as const`
            })
          }

          // For local development, import directly from theme
          if (isDev) {
            const templatePath = fileURLToPath(new URL(`./runtime/theme/${path ? `${path}/` : ''}${kebabCase(component)}`, import.meta.url))
            const themeUtilsPath = fileURLToPath(new URL('./utils/theme', import.meta.url))
            const defaultVariantsJson = JSON.stringify(options.theme?.defaultVariants) ?? 'undefined'
            const prefixJson = 'undefined'
            const unstyledJson = JSON.stringify(options.theme?.unstyled) ?? 'undefined'

            return [
              `import template from ${JSON.stringify(templatePath)}`,
              `import { applyDefaultVariants, applyPrefixToObject, applyUnstyled, getThemeClasses } from ${JSON.stringify(themeUtilsPath)}`,
              ...generateVariantDeclarations(variants),
              `const options = ${JSON.stringify(options, null, 2)}`,
              `let result = typeof template === 'function' ? (template as Function)(options) : template`,
              `result = applyDefaultVariants(result, ${defaultVariantsJson})`,
              `result = applyUnstyled(result, ${unstyledJson})`,
              `result = applyPrefixToObject(result, ${prefixJson})`,
              `const theme = ${json}`,
              `export default result as typeof theme`
            ].join('\n\n')
          }

          // For production build
          return [
            ...generateVariantDeclarations(variants),
            `export default ${json}`
          ].join('\n\n')
        }
      })
    }
  }

  if (options.prose !== false && (options.prose || options.mdc || options.content || (!!nuxt && (hasNuxtModule('@nuxtjs/mdc') || hasNuxtModule('@nuxt/content'))))) {
    hasProse = true

    const path = 'prose'

    writeThemeTemplate(themeProse, path)

    templates.push({
      filename: `b24ui/${path}/index.ts`,
      write: true,
      dependsOn: [],
      getContents: () => Object.keys(themeProse).map(component => `export { default as ${component} } from './${kebabCase(component)}'`).join('\n')
    })
  }

  if (options.content || (!!nuxt && hasNuxtModule('@nuxt/content'))) {
    hasContent = true

    writeThemeTemplate(themeContent, 'content')
  }

  writeThemeTemplate(theme)

  async function generateSources(app?: NuxtApp) {
    const sources: string[] = []

    // Layer + inline sources are Nuxt-only; the Vue integration relies on the
    // user's own Vite/Tailwind setup to scan their source.
    const layers = nuxt ? getLayerDirectories(nuxt).map(layer => layer.app) : []

    if (nuxt) {
      // Add layer sources
      for (const layer of layers) {
        sources.push(`@source "${layer}**/*";`)
      }

      // Add inline sources from Nuxt config (classes defined in config)
      const inlineConfigs = [
        nuxt.options.app?.rootAttrs?.class,
        nuxt.options.app?.head?.htmlAttrs?.class,
        nuxt.options.app?.head?.bodyAttrs?.class
      ]

      for (const value of inlineConfigs) {
        if (value && typeof value === 'string') {
          sources.push(`@source inline(${JSON.stringify(value)});`)
        }
      }
    }

    const prefix = options.tailwindPrefix ?? options.theme?.prefix
    if (prefix) {
      sources.push(`@source inline(${JSON.stringify(prefixedClasses.map(cls => `${prefix}:${cls}`).join(' '))});`)
    }

    let detected = vue?.detectedComponents
    if (detection && nuxt && resolve && layers.length) {
      const content = hasProse ? getLayerDirectories(nuxt).map(layer => join(layer.root, 'content')).filter(dir => existsSync(dir)) : []
      const pages = (list: NuxtPage[] = []): string[] => list.flatMap(page => [page.file, ...pages(page.children)]).filter((file): file is string => !!file)
      // addLayout can point at a generated copy of a module's layout.
      const layouts = Object.values(app?.layouts ?? {}).map(layout => layout.file.startsWith('#build/')
        ? app?.templates?.find(template => template.filename === layout.file.slice('#build/'.length))?.src
        : layout.file)
      const files = [...(app?.components ?? []).map(component => component.filePath), ...pages(app?.pages), ...layouts]
        .filter((file): file is string => !!file && !file.startsWith(runtimeDir!) && !layers.some(layer => file.startsWith(layer)))
      const manifest = app?.templates?.find(template => template.filename === 'content/manifest.ts')?.options?.manifest?.components
      const components = Array.isArray(manifest)
        ? manifest.filter(name => typeof name === 'string' && name.startsWith('B24')).map(name => name.slice(3))
        : []
      externalFiles = new Set(files)
      detected = await detectUsedComponents([...layers, ...content], 'B24', resolve('./runtime/components'),
        Array.isArray(detection) ? detection : undefined, { prose: hasProse, files, packages: packageDirs, components })
      const added = [...(detected ?? [])].filter(name => !previousDetectedComponents?.has(name))
      if (added.length) logger.success(`Bitrix24 UI detected ${added.length} components`)
      previousDetectedComponents = detected
    }

    const dev = nuxt?.options.dev ?? vue?.dev
    if (detection && detected?.size && !options.theme?.unstyled && dev) {
      // Only library themes can be missing from the generated CSS. The app
      // can also use useComponentProps for components with its own styles.
      const themes = [...Object.keys(theme), ...(hasContent ? Object.keys(themeContent) : [])]
      sources.push(`:root { --b24ui-themes: ${themes.sort().join(' ')}; }`)
      sources.push(`:root { --b24ui-detected: ${[...detected].map(name => camelCase(name)).sort().join(' ')}; }`)
    }

    // File sources inside node_modules can widen to the entire directory.
    // Keep every runtime theme intact and narrow only Tailwind's input.
    if (detection && detected?.size && !options.theme?.unstyled && (!dev || prefix)) {
      const selected: any[] = hasProse ? Object.values(themeProse) : []
      for (const name of detected) {
        const key = camelCase(name)
        const entry = (theme as any)[key] ?? (hasContent && (themeContent as any)[key])
        if (entry) selected.push(entry)
      }
      const classes = getThemeClasses(selected.map(entry => typeof entry === 'function' ? entry(options) : entry), prefix)
      if (classes.length) sources.push(`@source inline(${JSON.stringify(classes.join(' '))});`)
    } else {
      if (themeDir && (staticThemes || (dev && !prefix && !options.theme?.unstyled))) {
        sources.push(`@source ${JSON.stringify(themeDir)};`)
        if (!hasProse) sources.push(`@source not ${JSON.stringify(join(themeDir, 'prose'))};`)
        if (!hasContent) sources.push(`@source not ${JSON.stringify(join(themeDir, 'content'))};`)
      }
      sources.push('@source "./b24ui";')
    }

    return sources.join('\n')
  }

  const themeBlocks = `@theme static {}

@theme default inline {}
`

  /**
   * use to generate tw colors
   * in `index.css` add `@import '#build/b24ui.css';`
   * @memo This for compatibility only
   */
  templates.push({
    filename: CSS_TEMPLATE_FILENAME,
    write: true,
    // With component detection, the sources depend on the contents of the layer files
    // `detectUsedComponents` scans. Otherwise only on options and which layers exist.
    dependsOn: detection && nuxt
      ? ({ path }) => COMPONENT_DETECTION_WATCH_RE.test(path) && (
          externalFiles.has(path)
          || packageDirs.some(dir => path.startsWith(dir + '/'))
          || getLayerDirectories(nuxt).some(layer => path.startsWith(layer.app) || (hasProse && path.startsWith(join(layer.root, 'content') + '/')))
        )
      : [],
    getContents: ({ app }) => generateSources(app)
  })

  templates.push({
    filename: BASE_TEMPLATE_FILENAME,
    write: true,
    dependsOn: [],
    getContents: () => {
      const prefix = (options.tailwindPrefix ?? options.theme?.prefix) ? `${options.tailwindPrefix ?? options.theme?.prefix}:` : ''

      /**
       * @memo we remove `${prefix}text-legend`
       */
      return `@layer base {
  html {
    @apply ${prefix}scheme-light ${prefix}dark:scheme-dark ${prefix}edge-light:scheme-light ${prefix}edge-dark:scheme-light;
  }

  body {
    scrollbar-gutter: stable;
    background: var(--air-theme-background);
    @apply ${prefix}antialiased ${prefix}font-(family-name:--ui-font-family-system);
  }

  /* @deprecate This rule is deprecated and will be removed in version 3.0.0 */
  .sidebar-layout.--inner,
  .air-custom-bg {
    background: var(--air-theme-background);
  }
}`
    }
  })

  /**
   * The air design tokens, imported by `runtime/sources.css` where it used to
   * import `./air-design-tokens/index.css` directly. An absolute path: the
   * template is written to `.nuxt/` (Nuxt) or `node_modules/.b24ui-nuxt/`
   * (Vue), away from the runtime directory.
   */
  templates.push({
    filename: TOKENS_TEMPLATE_FILENAME,
    write: true,
    dependsOn: [],
    getContents: () => {
      return `@import ${JSON.stringify(join(runtimeDir ?? fileURLToPath(new URL('./runtime', import.meta.url)), tokensEntry(options.tokens)))};\n`
    }
  })

  // Static fallback shipped in the published npm package and exposed via
  // `package.json` `imports` so tooling that resolves `#build/b24ui.css` through
  // Node module resolution (Prettier, Tailwind IntelliSense) has something to
  // read. Strips `@source` directives (paths don't exist on consumer machines)
  // and the base rules (the runtime template handles them with the user's prefix,
  // avoiding an unprefixed `@apply` that breaks tooling when `theme.prefix` is set).
  templates.push({
    filename: 'b24ui.static.css',
    write: true,
    dependsOn: [],
    getContents: () => themeBlocks
  })

  templates.push({
    filename: 'b24ui/index.ts',
    write: true,
    dependsOn: [],
    getContents: () => [
      ...Object.keys(theme).map(component => `export { default as ${component} } from './${kebabCase(component)}'`),
      ...(hasContent ? Object.keys(themeContent).map(component => `export { default as ${component} } from './content/${kebabCase(component)}'`) : []),
      ...(hasProse ? [`export * as prose from './prose'`] : [])
    ].join('\n')
  })

  // FIXME: `typeof colors[number]` should include all colors from the theme
  templates.push({
    filename: 'types/b24ui.d.ts',
    dependsOn: [],
    getContents: () => {
      return `import * as b24ui from '#build/b24ui'
import type { TVConfig, TVMergeConfig, ThemeDefaultVariants, ThemeIcons, CustomThemes, DeepRequired } from '#b24ui/types'

type AppConfigUI = {
  prefix?: string
  unstyled?: boolean
  icons?: ThemeIcons
  defaultVariants?: ThemeDefaultVariants
  tv?: TVMergeConfig
} & TVConfig<typeof b24ui & CustomThemes>

type FlatOptions = 'prefix' | 'cacheSize'
type RuntimeTV = DeepRequired<Omit<TVMergeConfig, FlatOptions>> & Pick<TVMergeConfig, FlatOptions>
type AppConfigRuntimeUI = { tv: RuntimeTV } & Pick<AppConfigUI, 'prefix' | 'defaultVariants' | 'unstyled' | 'icons'> & typeof b24ui & CustomThemes

declare module '@nuxt/schema' {
  interface AppConfigInput {
    /** Local storage key for the color scheme. A null key disables persistence. */
    colorModeStorageKey?: string | null
    /**
     * Bitrix24 UI theme configuration
     * @see https://bitrix24.github.io/b24ui/docs/getting-started/theme/components/
     */
    b24ui?: AppConfigUI
  }
  interface CustomAppConfig {
    colorModeStorageKey: string | null
    b24ui: AppConfigRuntimeUI
  }
}

export {}
`
    }
  })

  templates.push({
    filename: 'b24ui-image-component.ts',
    write: true,
    // `app.components` only changes when a file is added or removed
    dependsOn: [],
    getContents: ({ app }) => {
      const image = app?.components?.find(c => c.pascalName === 'NuxtImg' && !/nuxt(?:-nightly)?\/dist\/app/.test(c.filePath))

      return [
        image ? genExport(image.filePath, [{ name: image.export, as: 'default' }]) : 'export default "img"',
        // an import, not a re-export: the imports plugin only rewrites `import ... from '#imports'`,
        // a re-export would bundle every side-effectful module behind `#imports`
        !!nuxt && hasNuxtModule('@nuxt/image', nuxt) ? `import { useImage } from '#imports'\nexport { useImage }` : 'export const useImage = undefined as undefined | (() => { options: { provider?: string } })'
      ].join('\n')
    }
  })

  return templates
}

export function addTemplates(options: ModuleOptions, nuxt: Nuxt, resolve: Resolver['resolve']) {
  const templates = getTemplates(options, nuxt, resolve)
  for (const template of templates) {
    if (template.filename!.endsWith('.d.ts')) {
      addTypeTemplate(template as NuxtTypeTemplate)
    } else {
      addTemplate(template)
    }
  }

  nuxt.hook('prepare:types', ({ references }) => {
    references.push({ path: resolve('./runtime/types/app.config.d.ts') })
  })
}
