import { mkdtemp, writeFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, it, expect, vi, afterEach } from 'vitest'
import { loadNuxt, logger } from '@nuxt/kit'
import { name as packageName, version as packageVersion } from '../../package.json'

/**
 * The module's own `setup()`, run the way Nuxt runs it.
 *
 * Every other spec in this repository mounts something the module has already
 * configured. That leaves the configuring itself untested, and #314 lived
 * exactly there: `b24ui.version` was a public, typed option that `setup()`
 * ignored, so `appConfig.version` always held the package's own version. There
 * is no failure signal for that class of bug — no error, no warning, just a
 * `<meta>` tag carrying the wrong string — and #324 fixed it while covering
 * only the consuming half (`test/plugins/ui-version.spec.ts` renders whatever
 * `appConfig.version` holds, including a value nothing put there).
 *
 * Calling `setup()` directly does not work: `defineNuxtModule` merges
 * `defaults` through defu before the body runs, and the body reaches for
 * `@nuxt/kit`'s ambient Nuxt context (`addPlugin`, `installModule`, …), which
 * only exists inside a real instance. `loadNuxt` gives us that instance
 * without a build — it resolves the config, installs modules and stops, which
 * is all this needs and takes a few seconds rather than a few minutes.
 *
 * This is why the suite has a third vitest project: the spec needs plain Node,
 * not the `nuxt` environment (which is itself a Nuxt instance) and not
 * happy-dom.
 */
const cwd = fileURLToPath(new URL('./fixture', import.meta.url))

async function loadFixture(overrides: Record<string, unknown> = {}, root = cwd) {
  const nuxt = await loadNuxt({ cwd: root, dev: false, overrides })
  try {
    return { appConfig: nuxt.options.appConfig, version: nuxt.options.appConfig.version, b24ui: nuxt.options.appConfig.b24ui, icon: (nuxt.options as any).icon }
  } finally {
    await nuxt.close()
  }
}

describe('module setup()', () => {
  // `@nuxt/icon` writes `width: 1em; height: 1em` per icon. Unlayered it beats Tailwind's `size-*`
  // (`@layer utilities`), so `<B24Icon class="size-15">` stayed 1em: the icon styles go into a lower layer.
  it('puts @nuxt/icon styles in a layer below utilities', { timeout: 60_000 }, async () => {
    const { icon } = await loadFixture()
    expect(icon.cssLayer).toBe('components')
  })

  it('bundles built-in and file icons without registering the legacy Nuxt icon module', { timeout: 60_000 }, async () => {
    const nuxt = await loadNuxt({ cwd, dev: false })
    try {
      expect(nuxt.options.plugins.some(plugin => String(typeof plugin === 'string' ? plugin : plugin.src).includes('/runtime/plugins/colors'))).toBe(false)
      const icons = new Set<string>()
      await nuxt.callHook('icon:clientBundleIcons', icons)
      expect([...icons]).toEqual(expect.arrayContaining([
        'bx24:outline-check-l',
        'bx24:animated-loader-clock',
        'bx24:file-type-typescript'
      ]))
      expect(nuxt.options._installedModules.some(module =>
        [module.meta?.name, module.entryPath].some(value => value?.includes('b24icons-nuxt'))
      )).toBe(false)
    } finally {
      await nuxt.close()
    }
  })

  // The first `loadNuxt` in the process pays for resolving the whole config;
  // later ones are an order of magnitude faster. Well under the ceiling, but
  // far over vitest's 5s default.
  it('honours a `b24ui.version` set in the app config (#314)', { timeout: 60_000 }, async () => {
    const { version } = await loadFixture({ b24ui: { version: '1.2.3-custom' } })

    // The assertion the bug would fail: before #324 this came back as the
    // package's own version, because `setup()` never read the option.
    expect(version).toBe('1.2.3-custom')
    expect(version).not.toBe(packageVersion)
  })

  it('falls back to the package version when none is set', { timeout: 60_000 }, async () => {
    const { version } = await loadFixture()

    // Pinned against `package.json` rather than a literal, so a release bump
    // does not have to touch this file — and so the fallback is asserted to be
    // *that* value rather than merely "some string".
    expect(version).toBe(packageVersion)
  })

  it('passes module color mode options to the runtime composable', { timeout: 60_000 }, async () => {
    const { appConfig } = await loadFixture({
      b24ui: { colorModeInitialValue: 'auto', colorModeTypeLight: 'edge-light' },
      appConfig: { colorModeStorageKey: null }
    })
    expect(appConfig.colorMode).toBe(true)
    expect(appConfig.colorModeInitialValue).toBe('auto')
    expect(appConfig.colorModeTypeLight).toBe('edge-light')
    expect(appConfig.colorModeStorageKey).toBeNull()
  })

  it('keeps an explicit null from the b24ui section and the module tuple', { timeout: 60_000 }, async () => {
    const { appConfig: section } = await loadFixture({ b24ui: { colorModeStorageKey: null } })
    expect(section.colorModeStorageKey).toBeNull()

    const { appConfig: tuple } = await loadFixture({}, fileURLToPath(new URL('./fixture-color-key', import.meta.url)))
    expect(tuple.colorModeStorageKey).toBeNull()
  })

  it('honours storage opt-outs above an inherited key', { timeout: 60_000 }, async () => {
    const layer = fileURLToPath(new URL('./fixture-color-layer', import.meta.url))
    for (const section of ['b24ui', 'appConfig']) {
      const { appConfig } = await loadFixture({ extends: [layer], [section]: { colorModeStorageKey: null } })
      expect(appConfig.colorModeStorageKey).toBeNull()
    }
  })

  it('uses the Tailwind prefix and icon layer from CSS together', { timeout: 60_000 }, async () => {
    const dir = await mkdtemp(join(tmpdir(), 'b24ui-layer-'))
    try {
      const path = join(dir, 'app.css')
      await writeFile(path, '@import "./theme.css";')
      await writeFile(join(dir, 'theme.css'), '@import "tailwindcss" layer(app) prefix(tw);')
      const { icon, b24ui } = await loadFixture({ css: [path] })
      expect(icon.cssLayer).toBe('app.components')
      expect(b24ui?.prefix).toBe('tw')
    } finally {
      await rm(dir, { recursive: true, force: true })
    }
  })

  it('threads `theme.prefix` into the app config', { timeout: 60_000 }, async () => {
    // `appConfig.version` and `appConfig.b24ui` are written by adjacent lines
    // of the same `setup()`, so a version-only spec would pass against a
    // module that had stopped configuring the theme altogether. `prefix` is
    // the part of that config an app can set, which makes it the half worth
    // asserting: it has to survive the same journey `version` does — through
    // `defaults`, through defu, into `getDefaultConfig`.
    const { b24ui } = await loadFixture({ b24ui: { theme: { prefix: 'smoke' } } })

    // Read without a cast on purpose. Until #486 this line needed one, because
    // `AppConfigRuntimeUI` picked only `tv` out of `AppConfigUI` while
    // `getDefaultConfig` wrote `prefix` too — so the module's own value was a
    // type error to read back. The type now declares it, and this assertion is
    // what would catch that being undone: drop `prefix` from the pick again and
    // `typecheck` fails here.
    expect(b24ui?.prefix).toBe('smoke')
    // Reached by `tv()` at render time to build twMerge's config; a `prefix`
    // that lands in one place and not the other is a live bug.
    // The variant engine types `mergeConfig` as a tailwind-merge config union that
    // `DeepRequired` flattens without `prefix`, hence the narrow cast.
    expect((b24ui?.tv?.mergeConfig as { prefix?: string } | undefined)?.prefix).toBe('smoke')
  })
})

/**
 * The `eslint` option (#25): the module hands `@bxshefby/b24ui-nuxt/eslint` to
 * `@nuxt/eslint` through its `eslint:config:addons` hook.
 *
 * `@nuxt/eslint` is not a dependency of this repository, so an inline module of
 * that name stands in for it: `hasNuxtModule('@nuxt/eslint')` is the only thing
 * the option asks of it. The hook is called here the way `@nuxt/eslint` calls
 * it, with the list it collects add-ons in.
 */
describe('module `eslint` option (#25)', () => {
  const eslintCwd = fileURLToPath(new URL('./fixture-eslint', import.meta.url))
  const css = join(eslintCwd, 'main.css')

  afterEach(() => {
    vi.restoreAllMocks()
  })

  async function addons(overrides: Record<string, unknown> = {}, from = eslintCwd) {
    const warn = vi.spyOn(logger, 'warn').mockImplementation(() => {})
    // The workspace is the fixture itself: the repository's own `eslint.config.mjs` registers
    // `eslint-plugin-better-tailwindcss`, and a workspace resolving to the repository root counts as having its own setup
    const nuxt = await loadNuxt({ cwd: from, dev: false, overrides: { workspaceDir: from, css: [css], ...overrides } })
    try {
      const collected: { name: string, getConfigs: () => { imports: { from: string, name: string, as: string }[], configs: string[] } }[] = []
      await nuxt.callHook('eslint:config:addons' as any, collected as any)
      return { collected, warnings: warn.mock.calls.map(args => String(args[0])) }
    } finally {
      await nuxt.close()
    }
  }

  it('automatically configures an eligible application', { timeout: 60_000 }, async () => {
    const { collected } = await addons()
    expect(collected).toHaveLength(1)
    expect(collected[0]!.getConfigs().configs).toEqual([`...b24ui(${JSON.stringify({ entryPoint: css })})`])
  })

  it('respects explicit opt-out', { timeout: 60_000 }, async () => {
    const { collected, warnings } = await addons({ b24ui: { eslint: false } })

    expect(collected).toEqual([])
    expect(warnings.filter(w => w.includes('`eslint`'))).toEqual([])
  })

  it('registers the config with the stylesheet that imports Tailwind CSS', { timeout: 60_000 }, async () => {
    const { collected } = await addons({ b24ui: { eslint: true } })

    expect(collected).toHaveLength(1)
    const { imports, configs } = collected[0]!.getConfigs()
    expect(imports).toEqual([{ from: expect.stringMatching(/^file:\/\/.*\/eslint\.mjs$/), name: 'default', as: 'b24ui' }])
    expect(configs).toEqual([`...b24ui(${JSON.stringify({ entryPoint: css })})`])
  })

  it('passes the options through and lets `entryPoint` win over `css`', { timeout: 60_000 }, async () => {
    const { collected } = await addons({ b24ui: { eslint: { entryPoint: css, ignore: ['^hook$'], rules: { 'no-palette-colors': 'error' } } }, css: [join(eslintCwd, 'plain.css')] })

    expect(collected[0]!.getConfigs().configs).toEqual([`...b24ui(${JSON.stringify({ entryPoint: css, ignore: ['^hook$'], rules: { 'no-palette-colors': 'error' } })})`])
  })

  it('silently skips missing dependencies, missing stylesheets and existing setups in automatic mode', { timeout: 60_000 }, async () => {
    for (const result of [await addons({}, cwd), await addons({ css: [] }), await addons({ workspaceDir: process.cwd() })]) {
      expect(result.collected).toEqual([])
      expect(result.warnings.filter(w => w.includes('`eslint`'))).toEqual([])
    }
  })

  it('warns and skips when `@nuxt/eslint` is missing', { timeout: 60_000 }, async () => {
    // The plain fixture installs nothing but this module
    const { collected, warnings } = await addons({ b24ui: { eslint: true } }, cwd)

    expect(collected).toEqual([])
    expect(warnings).toContainEqual(expect.stringContaining('needs the `@nuxt/eslint` module'))
  })

  it('warns and skips when no stylesheet imports Tailwind CSS', { timeout: 60_000 }, async () => {
    const { collected, warnings } = await addons({ b24ui: { eslint: true }, css: [join(eslintCwd, 'plain.css')] })

    expect(collected).toEqual([])
    expect(warnings).toContainEqual(expect.stringContaining('needs a stylesheet in `css`'))
  })

  it('leaves an `eslint.config` that registers the plugin alone', { timeout: 60_000 }, async () => {
    const { collected, warnings } = await addons({ b24ui: { eslint: true }, workspaceDir: process.cwd() })

    expect(collected).toEqual([])
    expect(warnings).toContainEqual(expect.stringContaining('already registers `eslint-plugin-better-tailwindcss`'))
  })

  it('selects the outer stylesheet and ignores commented imports', { timeout: 60_000 }, async () => {
    const dir = await mkdtemp(join(tmpdir(), 'b24ui-css-'))
    try {
      const commented = join(dir, 'comment.css')
      const entry = join(dir, 'entry.css')
      await writeFile(commented, '/* @import "tailwindcss"; */')
      await writeFile(entry, '@import "./nested.css";')
      await writeFile(join(dir, 'nested.css'), '@import "tailwindcss";')
      const { collected } = await addons({ css: [commented, entry] })
      expect(collected[0]!.getConfigs().configs).toEqual([`...b24ui(${JSON.stringify({ entryPoint: entry })})`])
    } finally {
      await rm(dir, { recursive: true, force: true })
    }
  })

  it.each([packageName, '@bitrix24/b24ui-nuxt'])('leaves an existing %s/eslint import alone', { timeout: 60_000 }, async (pkg) => {
    const workspace = await mkdtemp(join(tmpdir(), 'b24ui-eslint-'))
    try {
      // Globs with `/*` first: they must not hide the import behind a "comment"
      await writeFile(join(workspace, 'eslint.config.mjs'), `import b24ui from '${pkg}/eslint'\n\nexport default [{ files: ['**/*.vue', '**/*.ts'] }, ...b24ui({ entryPoint: 'main.css' })]\n`)
      const { collected, warnings } = await addons({ b24ui: { eslint: true }, workspaceDir: workspace })

      expect(collected).toEqual([])
      expect(warnings).toContainEqual(expect.stringContaining('or the Bitrix24 UI config'))
    } finally {
      await rm(workspace, { recursive: true, force: true })
    }
  })
})
