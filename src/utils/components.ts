import { existsSync, realpathSync } from 'node:fs'
import { readFile } from 'node:fs/promises'
import { consola } from 'consola'
import { dirname, join, normalize, resolve } from 'pathe'
import { globSync } from 'tinyglobby'
import { kebabCase, pascalCase } from 'scule'
import { resolvePathSync } from 'mlly'
import { PACKAGE_NAMES } from './package-names'

/**
 * Source extensions component detection scans.
 *
 * Shared because two places have to agree on it and neither can tell when they
 * stop: this glob, and the `dependsOn` of the CSS template that re-runs detection
 * during `nuxt dev` (`COMPONENT_DETECTION_WATCH_RE` in `../templates`). Upstream keeps
 * a literal in each and had to edit both when `.mts`/`.mjs`/`.cjs` were added;
 * an extension in one and not the other means a file that changes the answer
 * never triggers a refresh, which produces no error and no signal.
 */
export const COMPONENT_DETECTION_EXTENSIONS = ['vue', 'ts', 'mts', 'js', 'mjs', 'cjs', 'tsx', 'jsx', 'md', 'html'] as const

/**
 * Pattern to match:
 * - <B24Button in templates
 * - <b24-button in templates (kebab-case, mandatory for in-DOM templates)
 * - B24Button in script (imports, usage)
 * - <LazyB24Button / <lazy-b24-button (lazy components)
 * - LazyB24Button in script
 * - 'b24-button' as a whole string, like `resolveComponent('b24-button')`
 * - b24-button in Pug templates, with `pug`: at the start of a line, after `: `
 *   (block expansion) or in `#[...]` (tag interpolation). Only for `.vue` files,
 *   where Pug templates live: in Markdown or scripts those positions would match
 *   indented code and comments.
 *
 * The kebab form only matches in tag position or as a whole string: bare kebab
 * identifiers in scripts and prose would match far too much ordinary text.
 */
function createComponentPattern(prefix: string, pug = false): RegExp {
  // The prefix is user-configured, so it can carry regex metacharacters.
  const escapedPrefix = prefix.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
  const kebabPrefix = kebabCase(prefix).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

  const kebabStart = pug ? `(?:<|['"\`]|#\\[|^[ \\t]*|:[ \\t]+)` : `(?:<|['"\`])`
  const kebabEnd = pug ? `(?=[\\s/>'"\`(.#:\\]]|$)` : `(?=[\\s/>'"\`])`

  return new RegExp(`<(?:Lazy)?${escapedPrefix}([A-Z][a-zA-Z]+)|${kebabStart}(?:lazy-)?${kebabPrefix}-([a-z][a-z0-9-]*)${kebabEnd}|\\b(?:Lazy)?${escapedPrefix}([A-Z][a-zA-Z]+)\\b`, 'gm')
}

/**
 * Pattern to match the MDC syntax of Markdown content, block and inline:
 * `::b24-callout`, `:b24-badge{label="New"}`. Nuxt Content resolves these to the
 * prefixed component.
 */
function createMdcPattern(prefix: string): RegExp {
  const kebabPrefix = kebabCase(prefix).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')

  return new RegExp(`(?<![\\w-]):+${kebabPrefix}-([a-z][a-z0-9-]*)`, 'g')
}

/**
 * Pattern to match a component imported from its file, for apps that don't
 * register them: `import Button from '@bxshefby/b24ui-nuxt/components/Button.vue'`, or
 * `#b24ui/components/prose/Callout.vue` in Nuxt, subdirectories included
 * (`color-mode/ColorModeButton.vue`, `prose/callout/Note.vue`).
 */
const IMPORT_PATTERN = /(?:@bxshefby\/b24ui-nuxt|#b24ui)\/(?:runtime\/)?components\/(prose\/)?(?:[a-z-]+\/)*([A-Z]\w+)\.vue/g

/**
 * Pattern to match a theme imported to style a component of the app's own:
 * `import theme from '#build/b24ui/button'`, `#b24ui/theme/button` or
 * `@bxshefby/b24ui-nuxt/runtime/theme/button`.
 */
const THEME_IMPORT_PATTERN = /(?:#build\/b24ui|(?:@bxshefby\/b24ui-nuxt|#b24ui)\/(?:runtime\/)?theme)\/(prose\/)?(?:content\/)?([a-z][a-z0-9-]*)(?![\w-])/g

/**
 * The component name a pattern match refers to, normalised to prefix-less
 * PascalCase (`match[2]` is the kebab-case tag capture).
 */
function getMatchedComponent(match: RegExpMatchArray): string | undefined {
  if (match[2]) {
    return pascalCase(match[2])
  }

  return match[1] || match[3]
}

/**
 * Build a dependency graph of components by scanning their source files.
 *
 * Bitrix24 UI's own components always reference each other with the `U` prefix,
 * regardless of the user-configured prefix, so the graph pattern is fixed. The
 * user prefix only applies to the app scan in `detectUsedComponents`.
 */
async function buildComponentDependencyGraph(componentDir: string): Promise<Map<string, Set<string>>> {
  const dependencyGraph = new Map<string, Set<string>>()
  const componentPattern = createComponentPattern('B24')

  const componentFiles = globSync(['**/*.vue'], {
    cwd: componentDir,
    absolute: true,
    // Prose components share file basenames with nine regular components
    // (`prose/Tabs.vue` vs `Tabs.vue`), so they get their own `Prose` keys below
    ignore: ['prose/**']
  })
  const proseFiles = globSync(['prose/**/*.vue'], { cwd: componentDir, absolute: true })

  const nameOf = (file: string) => pascalCase(file.split('/').pop()!.replace('.vue', ''))

  // The pattern also matches ordinary identifiers (`URL` -> `RL`), so an edge
  // only counts when it points at a real component file.
  const componentNames = new Set(componentFiles.map(nameOf))

  for (const componentFile of [...componentFiles, ...proseFiles]) {
    try {
      const content = await readFile(componentFile, 'utf-8')
      const componentName = proseFiles.includes(componentFile) ? `Prose${nameOf(componentFile)}` : nameOf(componentFile)
      const dependencies = new Set<string>()

      const matches = content.matchAll(componentPattern)
      for (const match of matches) {
        const depName = getMatchedComponent(match)
        if (depName && depName !== componentName && componentNames.has(depName)) {
          dependencies.add(depName)
        }
      }

      // A local binding can omit the B24 prefix (FilterPanel -> FilterTrigger).
      for (const match of content.matchAll(/['"](\.\.?\/[^'"]+\.vue)['"]/g)) {
        const target = resolve(dirname(componentFile), match[1]!)
        if (componentFiles.includes(target)) dependencies.add(nameOf(target))
      }

      dependencyGraph.set(componentName, dependencies)
    } catch {
      // Ignore files that can't be read
    }
  }

  return dependencyGraph
}

/**
 * Recursively resolve all dependencies for a component
 */
function resolveComponentDependencies(
  component: string,
  dependencyGraph: Map<string, Set<string>>,
  resolved: Set<string> = new Set()
): Set<string> {
  if (resolved.has(component)) {
    return resolved
  }

  resolved.add(component)
  const dependencies = dependencyGraph.get(component)

  if (dependencies) {
    for (const dep of dependencies) {
      resolveComponentDependencies(dep, dependencyGraph, resolved)
    }
  }

  return resolved
}

/**
 * Resolve additional directories component detection should scan besides the root:
 * packages from `scanPackages` (they live in `node_modules`, which the root scan
 * skips) and user component dirs pointing outside the root.
 */
export function resolveExtraScanDirs(root: string, scanPackages?: string[], componentDirs?: string | string[]): string[] {
  const dirs = new Set<string>()

  // Resolve workspace links before registering watchers, which skip node_modules.
  const addPackage = (dir: string) => dirs.add(normalize(realpathSync(dir)))

  for (const pkg of scanPackages || []) {
    try {
      // `<pkg>/package.json` resolves to the package root in every layout,
      // including pnpm's `.pnpm` store and workspace links (whose entry files
      // resolve to a realpath outside `node_modules`, where an entry-based
      // lookup would land on the build output directory instead).
      addPackage(dirname(normalize(resolvePathSync(`${pkg}/package.json`, { url: join(root, '_index.mjs') }))))
    } catch {
      try {
        // Fallback for packages whose `exports` don't expose `./package.json`:
        // resolve the entry and slice at the last `node_modules/<pkg>/`.
        const entry = normalize(resolvePathSync(pkg, { url: join(root, '_index.mjs') }))
        const marker = `node_modules/${pkg}`
        const index = entry.lastIndexOf(`${marker}/`)
        addPackage(index === -1 ? dirname(entry) : entry.slice(0, index + marker.length))
      } catch {
        consola.warn(`Bitrix24 UI could not resolve \`${pkg}\` from \`scanPackages\`: it will not be scanned for component detection`)
      }
    }
  }

  const rootDir = normalize(root)
  const userDirs = Array.isArray(componentDirs) ? componentDirs : componentDirs ? [componentDirs] : []
  for (const dir of userDirs) {
    // `dirs` entries can be globs: scan from the static prefix.
    const resolved = resolve(root, dir.split(/[*{]/)[0]!)
    // Dirs inside the root are already covered by the root scan.
    if (resolved !== rootDir && !resolved.startsWith(`${rootDir}/`) && existsSync(resolved)) {
      dirs.add(resolved)
    }
  }

  return [...dirs]
}

/**
 * Detect components used in the project by scanning source files
 */
export async function detectUsedComponents(
  dirs: string[],
  prefix: string,
  componentDir: string,
  includeComponents?: string[],
  { prose = false, files = [], packages = [], components = [], warn = true }: {
    /** Prose components render from Markdown, which can't be traced, so what they render is always included. */
    prose?: boolean
    /** Files to scan besides the dirs, like components registered from elsewhere. */
    files?: string[]
    /** Explicit package roots can be workspace links outside node_modules. */
    packages?: string[]
    /** Prefix-free names from the Nuxt Content manifest. */
    components?: string[]
    warn?: boolean
  } = {}
): Promise<Set<string> | undefined> {
  const detectedComponents = new Set<string>(components)
  // Theme files by path (`page-cta`, `prose/callout`), matched to a component
  // once the graph is built, since their kebab-case name loses acronyms (`PageCTA`)
  const themeImports = new Set<string>()

  // Add manually specified components
  if (includeComponents && includeComponents.length > 0) {
    for (const component of includeComponents) {
      detectedComponents.add(component)
    }
  }

  const componentPattern = createComponentPattern(prefix)
  const vuePattern = createComponentPattern(prefix, true)
  const mdcPattern = createMdcPattern(prefix)

  const scan = (file: string, content: string) => {
    for (const match of content.matchAll(file.endsWith('.vue') ? vuePattern : componentPattern)) {
      const componentName = getMatchedComponent(match)
      if (componentName) {
        detectedComponents.add(componentName)
      }
    }
    for (const alias of PACKAGE_NAMES.slice(1)) content = content.replaceAll(alias + '/', PACKAGE_NAMES[0] + '/')
    for (const match of content.matchAll(IMPORT_PATTERN)) {
      detectedComponents.add(match[1] ? `Prose${match[2]}` : match[2]!)
    }
    for (const match of content.matchAll(THEME_IMPORT_PATTERN)) {
      themeImports.add(`${match[1] ?? ''}${match[2]}`)
    }
    if (file.endsWith('.md')) {
      for (const match of content.matchAll(mdcPattern)) {
        detectedComponents.add(pascalCase(match[1]!))
      }
    }
  }

  // Scan all source files for component usage across all layers
  for (const dir of new Set([...dirs, ...packages])) {
    // `scanPackages` directories ship their code in `dist/` (and as
    // `.mjs`/`.cjs`), so the build-output ignores only apply to project dirs.
    const isPackageDir = packages.includes(dir) || normalize(dir).includes('node_modules/')

    const appFiles = globSync([`**/*.{${COMPONENT_DETECTION_EXTENSIONS.join(',')}}`], {
      cwd: dir,
      followSymbolicLinks: false,
      // `**/` prefixes so nested dirs are skipped too: the Vue integration
      // scans the whole Vite root, not just Nuxt layer `app/` directories.
      // Declaration files can't render components, and the generated
      // `components.d.ts` declares every component ever rendered, which would
      // keep anything used once detected forever.
      ignore: isPackageDir
        ? ['**/node_modules/**', '**/*.d.ts']
        : ['**/node_modules/**', '**/.nuxt/**', '**/dist/**', '**/*.d.ts']
    })

    for (const file of appFiles) {
      try {
        scan(file, await readFile(join(dir, file), 'utf-8'))
      } catch {
        // Ignore files that can't be read
      }
    }
  }

  for (const file of files) {
    try {
      scan(file, await readFile(file, 'utf-8'))
    } catch {
      // Ignore files that can't be read
    }
  }

  // Nothing found in the app keeps every theme, prose or not
  if (detectedComponents.size === 0 && themeImports.size === 0) {
    return undefined
  }

  // Build dependency graph of components
  const dependencyGraph = await buildComponentDependencyGraph(componentDir)

  const byThemeFile = new Map([...dependencyGraph.keys()].map(name => [name.startsWith('Prose') ? `prose/${kebabCase(name.slice('Prose'.length))}` : kebabCase(name), name]))
  for (const file of themeImports) {
    const component = byThemeFile.get(file)
    if (component) {
      detectedComponents.add(component)
    }
  }

  // The pattern also matches ordinary identifiers (`URL` -> `RL`, `UUID` ->
  // `UID`), and `includeComponents` names arrive unvalidated: filter against
  // the real component files so junk can't defeat the include-everything
  // fallback below (blanking every theme in the Vue integration), and so a
  // typo in `componentDetection: [...]` surfaces instead of silently doing
  // nothing.
  const canonical = (name: string) => byThemeFile.get(kebabCase(name)) ?? name
  const unknownComponents = includeComponents?.filter(component => !dependencyGraph.has(canonical(component)))
  if (warn && unknownComponents?.length) {
    consola.warn(`Bitrix24 UI \`componentDetection\` includes unknown components: ${unknownComponents.join(', ')}`)
  }

  const validComponents = Array.from(detectedComponents, canonical).filter(component => dependencyGraph.has(component))
  if (validComponents.length === 0) {
    return undefined
  }

  // Resolve all dependencies for detected components
  if (prose) {
    for (const component of dependencyGraph.keys()) {
      if (component.startsWith('Prose')) {
        validComponents.push(component)
      }
    }
  }

  const allComponents = new Set<string>()
  for (const component of validComponents) {
    resolveComponentDependencies(component, dependencyGraph, allComponents)
  }

  // The prose nodes only exist to reach what they render, their themes come as a whole
  for (const component of allComponents) {
    if (component.startsWith('Prose')) {
      allComponents.delete(component)
    }
  }

  return allComponents
}

export function componentDetection(options: { componentDetection?: boolean | string[], experimental?: { componentDetection?: boolean | string[] } }) {
  return options.componentDetection ?? options.experimental?.componentDetection ?? true
}
