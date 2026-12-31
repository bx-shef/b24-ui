import { mkdirSync, mkdtempSync, readFileSync, realpathSync, rmSync, symlinkSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, resolve } from 'pathe'
import { globSync } from 'tinyglobby'
import { describe, it, expect } from 'vitest'
import { createHooks } from 'hookable'
import { nuxtCtx, runWithNuxtContext } from '@nuxt/kit'
import type { Nuxt, NuxtTemplate } from '@nuxt/schema'
import type { ModuleOptions } from '../../src/module'
import { BASE_TEMPLATE_FILENAME, CSS_TEMPLATE_FILENAME, addTemplates, getTemplates, prefixedClasses } from '../../src/templates'
import { COMPONENT_DETECTION_EXTENSIONS } from '../../src/utils/components'

describe('getTemplates', () => {
  const options = {} as ModuleOptions

  it('registers the css template under the shared filename constant', () => {
    const filenames = getTemplates(options).map(template => template.filename)

    expect(filenames).toContain(CSS_TEMPLATE_FILENAME)
  })

  it('writes that template to disk, which is what makes it importable as `#build/b24ui.css`', () => {
    const cssTemplate = getTemplates(options).find(template => template.filename === CSS_TEMPLATE_FILENAME)

    expect(cssTemplate?.write).toBe(true)
  })

  // Viewport scrollbars and the canvas take `color-scheme` from the root element: set on `body` alone
  // it styles native controls but leaves the page scrollbar light on a dark page.
  it.each([
    ['', ''],
    ['b24', 'b24:']
  ])('applies the color scheme to `html` and not to `body` (prefix %j)', async (prefix, applied) => {
    const cssTemplate = getTemplates({ theme: { prefix } } as ModuleOptions).find(template => template.filename === BASE_TEMPLATE_FILENAME)
    const css = await (cssTemplate!.getContents as any)({ nuxt: {}, app: {}, options: {} }) as string
    const rule = (selector: string) => css.match(new RegExp(`\\n  ${selector} \\{([^}]*)\\}`))?.[1] ?? ''

    expect(rule('html')).toContain(`@apply ${applied}scheme-light ${applied}dark:scheme-dark ${applied}edge-light:scheme-light ${applied}edge-dark:scheme-light;`)
    expect(rule('body')).toContain(`@apply ${applied}antialiased`)
    expect(rule('body')).not.toContain('scheme-')
  })

  it('skips prose themes with `prose: false`', () => {
    const hasProse = (overrides: Partial<ModuleOptions>) => {
      return getTemplates({ ...overrides } as ModuleOptions).some(template => template.filename === 'b24ui/prose/index.ts')
    }

    expect(hasProse({ content: true })).toBe(true)
    expect(hasProse({ content: true, prose: false })).toBe(false)
  })
})

function createNuxt(): Nuxt {
  const hooks = createHooks()
  return {
    hooks,
    hook: hooks.hook,
    callHook: hooks.callHook,
    options: {
      dev: true,
      watch: [],
      rootDir: '/app',
      srcDir: '/app/app',
      buildDir: '/app/.nuxt',
      alias: {},
      appConfig: {},
      app: {},
      modules: [],
      _installedModules: [],
      _layers: [{ cwd: '/app', config: { rootDir: '/app', srcDir: '/app/app' } }],
      build: { templates: [] },
      vite: {}
    }
  } as unknown as Nuxt
}

// The templates Nuxt recompiles when an existing file is saved, following the `dependsOn`
// contract: a template that declares nothing is always recompiled.
function recompiledOn(templates: NuxtTemplate[], nuxt: Nuxt, path: string) {
  return templates.filter(({ dependsOn, options }) => {
    if (typeof dependsOn === 'function') {
      return dependsOn({ event: 'change', path }, { nuxt, app: {} as any, options: options ?? {} })
    }
    return !dependsOn || dependsOn.length > 0
  }).map(template => template.filename)
}

/**
 * The `experimental.componentDetection` CSS template used to be refreshed by a
 * `builder:watch` hook filtering `updateTemplates` on a filename — spelled
 * `b24ui.css` where the template was registered and `ui.css` in the watcher, so
 * the refresh silently matched nothing. Nuxt now asks each template whether a
 * change concerns it (`dependsOn`), so the filename is declared once, on the
 * template itself. The cases below run the predicate Nuxt really calls against
 * the templates the module really registers.
 */
describe('regeneration on file changes', () => {
  it('recompiles no template without component detection', () => {
    const nuxt = createNuxt()
    const templates = runWithNuxtContext(nuxt, () => getTemplates({ componentDetection: false } as ModuleOptions, nuxt, () => '/b24ui/runtime/components'))

    expect(recompiledOn(templates, nuxt, '/app/app/pages/index.vue')).toEqual([])
  })

  it(`recompiles only \`${CSS_TEMPLATE_FILENAME}\` when a scanned file changes with component detection`, () => {
    const nuxt = createNuxt()
    const templates = runWithNuxtContext(nuxt, () => getTemplates({ experimental: { componentDetection: true } } as ModuleOptions, nuxt, () => '/b24ui/runtime/components'))

    expect(recompiledOn(templates, nuxt, '/app/app/pages/index.vue')).toEqual([CSS_TEMPLATE_FILENAME])
    expect(recompiledOn(templates, nuxt, '/app/app/composables/useThing.ts')).toEqual([CSS_TEMPLATE_FILENAME])
    expect(recompiledOn(templates, nuxt, '/app/server/api/thing.ts')).toEqual([])
    expect(recompiledOn(templates, nuxt, '/app/app/assets/main.css')).toEqual([])
  })

  it('registers linked package sources with the Nuxt watcher', async () => {
    const root = realpathSync(mkdtempSync(join(tmpdir(), 'b24ui-workspace-')))
    try {
      const nuxt = createNuxt()
      nuxt.options.rootDir = root
      const pkg = join(root, 'shared')
      mkdirSync(join(root, 'node_modules'))
      mkdirSync(join(pkg, 'dist'), { recursive: true })
      writeFileSync(join(pkg, 'package.json'), JSON.stringify({ name: 'shared-ui', main: 'dist/index.mjs' }))
      const entry = join(pkg, 'dist/index.mjs')
      writeFileSync(entry, 'export const render = () => h(B24Chip)')
      symlinkSync(pkg, join(root, 'node_modules/shared-ui'), 'junction')
      const templates = runWithNuxtContext(nuxt, () => getTemplates({ scanPackages: ['shared-ui'] } as ModuleOptions, nuxt, file => resolve('src', file)))
      expect(nuxt.options.watch).toContain(pkg)
      expect(recompiledOn(templates, nuxt, entry)).toEqual([CSS_TEMPLATE_FILENAME])
      const css = await templates.find(t => t.filename === CSS_TEMPLATE_FILENAME)!.getContents!({ app: {} } as any)
      expect(css).toMatch(/--b24ui-themes:[^;]*\bcommandPalette\b/)
      expect(css).toMatch(/--b24ui-detected:[^;]*\bchip\b/)
    } finally {
      rmSync(root, { recursive: true, force: true })
    }
  })

  it('includes module layouts and custom Content collections in the Nuxt CSS marker', async () => {
    const root = mkdtempSync(join(tmpdir(), 'b24ui-layout-'))
    try {
      const layout = join(root, 'layout.vue')
      writeFileSync(layout, '<template><B24Calendar /></template>')
      const nuxt = createNuxt()
      const templates = runWithNuxtContext(nuxt, () => getTemplates({ componentDetection: true } as ModuleOptions, nuxt, file => resolve('src', file)))
      const app = {
        layouts: { external: { file: '#build/external.vue' } },
        templates: [
          { filename: 'external.vue', src: layout },
          { filename: 'content/manifest.ts', options: { manifest: { components: ['B24Chart', 'OtherWidget'] } } }
        ]
      }
      const css = await templates.find(t => t.filename === CSS_TEMPLATE_FILENAME)!.getContents!({ app } as any)
      expect(css).toMatch(/--b24ui-detected:[^;]*\bcalendar\b/)
      expect(css).toMatch(/--b24ui-detected:[^;]*\bchart\b/)
      expect(recompiledOn(templates, nuxt, layout)).toEqual([CSS_TEMPLATE_FILENAME])
    } finally {
      rmSync(root, { recursive: true, force: true })
    }
  })

  it('reacts to every source extension component detection scans', () => {
    const nuxt = createNuxt()
    const templates = runWithNuxtContext(nuxt, () => getTemplates({ experimental: { componentDetection: true } } as ModuleOptions, nuxt, () => '/b24ui/runtime/components'))

    // Driven off the shared list rather than a literal: the dependency and the
    // scan glob are two halves of one decision, and an extension added to one
    // and not the other means a file that changes the answer never triggers a
    // refresh — no error, no signal.
    expect(COMPONENT_DETECTION_EXTENSIONS.length).toBeGreaterThan(4)

    for (const extension of COMPONENT_DETECTION_EXTENSIONS) {
      expect(recompiledOn(templates, nuxt, `/app/app/a.${extension}`)).toEqual([CSS_TEMPLATE_FILENAME])
    }
  })

  it('leaves regeneration to Nuxt when a file changes', async () => {
    const nuxt = createNuxt()
    const requests: unknown[] = []
    nuxt.hook('builder:generateApp', options => void requests.push(options))
    nuxtCtx.set(nuxt)
    try {
      addTemplates({ experimental: { componentDetection: true } } as ModuleOptions, nuxt, () => '/b24ui/runtime/components')
      await nuxt.callHook('builder:watch', 'change', 'pages/index.vue')
    } finally {
      nuxtCtx.unset()
    }

    expect(requests).toEqual([])
  })

  it('shares that list with the scan glob instead of repeating it', () => {
    // If the glob went back to a literal the two could drift apart again with
    // every test above still green.
    const source = readFileSync(resolve(process.cwd(), 'src/utils/components.ts'), 'utf-8')

    expect(source).toMatch(/globSync\(\[`\*\*\/\*\.\{\$\{COMPONENT_DETECTION_EXTENSIONS\.join\(','\)\}\}`\]/)
  })
})

describe('prefixedClasses', () => {
  it('lists every class components pass to `usePrefix`', () => {
    const componentDir = join(process.cwd(), 'src/runtime/components')
    const classes = new Set<string>()
    for (const file of globSync('**/*.vue', { cwd: componentDir })) {
      for (const [, value] of readFileSync(join(componentDir, file), 'utf8').matchAll(/\bprefix\(\s*'([^']+)'\s*\)/g)) {
        value!.split(/\s+/).filter(Boolean).forEach(cls => classes.add(cls))
      }
    }

    expect([...classes].sort()).toEqual(prefixedClasses)
  })

  it(`adds them to \`${CSS_TEMPLATE_FILENAME}\` with \`tailwindPrefix\``, async () => {
    const cssTemplate = getTemplates({ tailwindPrefix: 'tw', theme: { prefix: 'legacy' } } as ModuleOptions).find(template => template.filename === CSS_TEMPLATE_FILENAME)

    expect(await cssTemplate!.getContents!({} as any)).toContain(`@source inline("${prefixedClasses.map(cls => `tw:${cls}`).join(' ')}");`)
  })

  it('adds nothing without `theme.prefix`', async () => {
    const cssTemplate = getTemplates({} as ModuleOptions).find(template => template.filename === CSS_TEMPLATE_FILENAME)

    expect(await cssTemplate!.getContents!({} as any)).not.toContain(':peer')
  })
})

describe('packaged Air themes', () => {
  it.each(['nuxt', 'vue'])('links static themes and scans their package in %s', async (adapter) => {
    const runtimeDir = join(process.cwd(), 'src/runtime')
    const resolveRuntime = adapter === 'nuxt' ? () => runtimeDir : undefined
    const templates = getTemplates({ prose: true } as ModuleOptions, undefined, resolveRuntime, adapter === 'vue' ? { runtimeDir } : undefined)
    const contents = (name: string) => templates.find(t => t.filename === name)!.getContents!({} as any)
    const css = await contents(CSS_TEMPLATE_FILENAME)
    expect(css).toContain(`@source "${runtimeDir}/theme";`)
    expect(css).toContain(`@source not "${runtimeDir}/theme/content";`)
    expect(await contents('b24ui/button.ts')).toContain(`export { default } from "${runtimeDir}/theme/button"`)
    expect(await contents('b24ui/prose/code.ts')).toContain('/theme/prose/code"')
    expect(await contents('b24ui/input-menu.ts')).toContain('itemLeadingAvatar')
    for (const template of templates.filter(t => t.filename?.startsWith('b24ui/'))) {
      const code = await template.getContents!({} as any)
      const path = code.match(/^export \{ default \} from "([^"]+)"/)?.[1]
      if (path) expect(readFileSync(`${path}.ts`, 'utf8')).toContain('export default')
    }
  })

  it.each([{ tailwindPrefix: 'tw' }, { theme: { prefix: 'tw' } }, { theme: { unstyled: true } }, { theme: { defaultVariants: { size: 'lg' } } }])('retains the transformed theme for %o', async (options) => {
    const templates = getTemplates(options as ModuleOptions, undefined, undefined, { runtimeDir: '/pkg/runtime' })
    const contents = (name: string) => templates.find(t => t.filename === name)!.getContents!({} as any)
    expect(await contents('b24ui/button.ts')).toContain('leadingAvatar')
    expect(await contents(CSS_TEMPLATE_FILENAME)).not.toContain('/pkg/runtime/theme')
  })
})

describe('Air component detection', () => {
  it('narrows CSS by default without stripping runtime themes and respects opt-out', async () => {
    const runtimeDir = join(process.cwd(), 'src/runtime')
    const vue = { runtimeDir, detectedComponents: new Set(['Button']) }
    const css = async (options: ModuleOptions) => {
      const templates = getTemplates(options, undefined, undefined, vue)
      expect(await templates.find(t => t.filename === 'b24ui/calendar.ts')!.getContents!({} as any)).toContain('/theme/calendar')
      return templates.find(t => t.filename === CSS_TEMPLATE_FILENAME)!.getContents!({} as any)
    }
    const detected = await css({})
    expect(detected).not.toContain('--b24ui-themes')
    expect(detected).toContain('--style-filled-success')
    expect(detected).not.toContain('grid-cols-7')
    expect(await css({ experimental: { componentDetection: false } })).toContain('@source "./b24ui";')
    expect(await css({ componentDetection: true, experimental: { componentDetection: false } })).toEqual(detected)
  })
})

it('watches Air theme sources in dev even with a default size but respects unstyled', async () => {
  const vue = { runtimeDir: '/pkg/runtime', dev: true, detectedComponents: new Set(['Button']) }
  const css = async (unstyled: boolean) => {
    const templates = getTemplates({ theme: { defaultVariants: { size: 'lg' }, unstyled } }, undefined, undefined, vue)
    return templates.find(t => t.filename === CSS_TEMPLATE_FILENAME)!.getContents!({} as any)
  }
  expect(await css(false)).toContain('@source "/pkg/runtime/theme";')
  expect(await css(true)).not.toContain('/pkg/runtime/theme')
})
