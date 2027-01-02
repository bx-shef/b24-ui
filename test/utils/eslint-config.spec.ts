import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, it, expect, beforeAll } from 'vitest'
import { ESLint } from 'eslint'
import { createConfigForNuxt } from '@nuxt/eslint-config/flat'
import { computeShades, render } from '../../scripts/eslint-shades.mjs'
import b24ui from '../../src/eslint'
import { SHADE_TOKENS, HUE_TOKENS } from '../../src/utils/eslint-shades'
import type { Bitrix24UIESLintOptions } from '../../src/eslint'
import { registersESLintConfig } from '../../src/utils/eslint'
import { name as packageName } from '../../package.json'

/**
 * `@bxshefby/b24ui-nuxt/eslint` (nuxt/ui@200b0bf, #25).
 *
 * Upstream's rules are written against Nuxt UI's palette (`primary` / `neutral`,
 * `neutral-*` → `text-default`). Here the suggestions are b24ui's own tokens, and
 * the spec pins both halves: the rules fire on what they should, and every token
 * a message suggests exists in the stylesheet — an invented token would send
 * users to a class that generates nothing.
 */
const root = process.cwd()
const entryPoint = join(root, 'playgrounds/nuxt/app/assets/css/main.css')

const themeCss = readFileSync(join(root, 'src/runtime/sources.css'), 'utf-8')
const colorsCss = readFileSync(join(root, 'src/runtime/air-design-tokens/tw-style/colors.css'), 'utf-8')

/** The `@theme` namespaces `index.css` fills, by the utility that reads them. */
const NAMESPACES: Record<string, string> = {
  text: 'text-color',
  bg: 'background-color',
  border: 'border-color',
  divide: 'divide-color',
  ring: 'ring-color'
}

function themeTokens(namespace: string) {
  return new Set([...themeCss.matchAll(new RegExp(`--${namespace}-([a-z-]+):`, 'g'))].map(m => m[1]!))
}
const brandColors = new Set([...colorsCss.matchAll(/^\s*--color-([a-z-]+):/gm)].map(m => m[1]!))

async function lint(code: string, filename: string, options: Partial<Bitrix24UIESLintOptions> = {}) {
  const config = await createConfigForNuxt({ features: { tooling: false, stylistic: false } })
    .append(b24ui({ entryPoint, ...options }))
    .toConfigs()
  const eslint = new ESLint({ cwd: root, overrideConfigFile: true, overrideConfig: config as any })
  const [result] = await eslint.lintText(code, { filePath: join(root, filename) })
  // Only this config's rules: the Nuxt base config brings its own, like `vue/multi-word-component-names`
  return result!.messages.filter(m => m.ruleId?.startsWith('better-tailwindcss/'))
}

const vue = (template: string) => `<script setup lang="ts"></script>\n<template>\n  ${template}\n</template>\n`
const restricted = (messages: { ruleId: string | null, message: string }[]) => messages.filter(m => m.ruleId === 'better-tailwindcss/no-restricted-classes').map(m => m.message)

describe('@bxshefby/b24ui-nuxt/eslint', { timeout: 120_000 }, () => {
  describe('no-palette-colors', () => {
    it('checks item classes, b24ui slots and table metadata in objects and calls', async () => {
      const messages = restricted(await lint(`
        const items = [{ class: 'text-red-500', b24ui: { itemLabel: ['text-gray-500', ['text-sky-500']] } }]
        const button = h(B24Button, { class: sorted ? 'bg-blue-500' : 'p-2' })
        const columns = [{ meta: { class: { th: 'text-amber-500' } }, columns: [{ meta: { class: { td: 'text-lime-500' } } }] }]
        const meta = { class: { tr: 'bg-green-500' } }
        const refItems = ref([{ class: 'text-pink-500' }])
        const computedItems = computed(() => [{ class: 'text-teal-500' }])
        const column = columnHelper.accessor('id', { meta: { class: { td: 'text-cyan-500' } } })
      `, 'columns.ts'))
      expect(messages).toHaveLength(10)
      for (const color of ['red', 'gray', 'sky', 'blue', 'amber', 'lime', 'green', 'pink', 'teal', 'cyan']) {
        expect(messages.some(message => message.includes(`${color}-500`))).toBe(true)
      }
    })

    it('checks conditional class keys and bound items', async () => {
      const messages = restricted(await lint(vue(`<B24Select :items="[{ class: { 'text-red-500': active }, b24ui: { item: 'text-gray-500' } }]" />`), 'a.vue'))
      expect(messages).toHaveLength(2)
    })

    it('checks app.use and skips Air child props while keeping fileSize classes', async () => {
      const bound = `app.use(b24UiPlugin, { b24ui: {
        tooltip: { slots: { kbdsAccent: 'default' } },
        fileUpload: { slots: { fileSize: 'text-pink-500' } }
      } })`
      const app = await lint(bound, 'main.ts', { rules: { 'no-unknown-classes': 'error' } })
      expect(app).toHaveLength(1)
      expect(restricted(app)[0]).toContain('text-pink-500')
      const items = `const items = [{ b24ui: { tokens: 'components', colorModeStorageKey: 'my-storage-key', color: 'air-primary', itemLeadingChipSize: 'md', itemLeadingAvatarSize: 'xs', kbdsAccent: 'default', fileSize: 'text-red-500' } }]`
      const messages = await lint(items, 'items.ts', { rules: { 'no-unknown-classes': 'error' } })
      expect(messages.filter(m => m.ruleId === 'better-tailwindcss/no-unknown-classes')).toEqual([])
      expect(restricted(messages)).toHaveLength(1)
    })

    it('skips labels, style, functions and module options', async () => {
      expect(restricted(await lint(`
        const columns = [{ meta: { style: { th: 'color: red' }, class: { td: () => 'text-teal-500' } } }]
        const link = { label: 'text-rose-500', icon: 'i-lucide-text-red-500' }
        const options = { b24ui: { colors: { primary: 'text-red-500' }, prefix: 'text-red-500', scanPackages: ['text-red-500'] } }
        export default defineNuxtConfig({ b24ui: { prefix: 'text-red-500' } })
      `, 'options.ts'))).toEqual([])
    })

    it('suggests the token nearest to the shade, measured on the real palettes', async () => {
      // Air gray-900 is close to the secondary text tokens; gray-700 is close to dimmed text.
      const messages = restricted(await lint(vue('<div class="text-gray-900 text-gray-700 bg-gray-50 bg-gray-100 border-gray-200 ring-zinc-200" />'), 'a.vue'))

      expect(messages).toEqual([
        expect.stringContaining('Use `text-muted` or `text-description` or `text-label` instead'),
        expect.stringContaining('Use `text-dimmed` instead'),
        expect.stringContaining('Use `bg-muted` instead'),
        expect.stringContaining('Use `bg-muted` instead'),
        expect.stringContaining('Use `border-muted` instead'),
        expect.stringContaining('Use `ring-accented` instead')
      ])
    })

    it('treats `neutral` as a Tailwind gray, there is no alias over it', async () => {
      const messages = restricted(await lint(vue('<div class="text-neutral-600" />'), 'a.vue'))

      expect(messages).toEqual([expect.stringContaining('Use `text-muted` or `text-description` or `text-label` instead')])
    })

    it('distinguishes numeric utilities and font sizes from Air shades', async () => {
      const messages = restricted(await lint(vue('<div class="bg-cover bg-linear-50 hover:bg-linear-50/oklab bg-conic-50 outline-offset-50 md:-outline-offset-50! ring-offset-50 border-spacing-50 border-spacing-x-50 border-x-50 divide-x-50 text-base bg-base-50" />'), 'a.vue'))

      expect(messages).toEqual([expect.stringContaining('Use `bg-muted` instead')])
    })

    it('catches the air `base` palette like `gray`, but not the `text-base` font size', async () => {
      const messages = restricted(await lint(vue('<div class="bg-base-50 text-base text-base-900 bg-base-700" />'), 'a.vue'))

      expect(messages).toEqual([
        expect.stringContaining('Use `bg-muted` instead'),
        expect.stringContaining('Use `text-muted` or `text-description` or `text-label` instead'),
        expect.stringContaining('Use a semantic token instead: `bg-default`')
      ])
    })

    it('keeps the variants and the opacity modifier in the suggestion', async () => {
      const messages = restricted(await lint(vue('<div class="md:hover:text-gray-900/50" />'), 'a.vue'))

      expect(messages).toEqual([expect.stringContaining('`md:hover:text-label/50`')])
    })

    it('points a `dark:` or `edge-dark:` class at the token that follows the color mode', async () => {
      const messages = restricted(await lint(vue('<div class="dark:text-gray-300 edge-dark:text-gray-300 md:edge-dark:hover:text-gray-300" />'), 'a.vue'))

      expect(messages).toEqual([
        expect.stringContaining('In dark mode it\'s `text-muted` or `text-label`'),
        expect.stringContaining('In dark mode it\'s `text-muted` or `text-label`'),
        expect.stringContaining('In dark mode it\'s `md:hover:text-muted` or `md:hover:text-label`')
      ])
    })

    it('suggests no token for a shade that is far from all of them, and no `accented` for a gray `bg` or `border`', async () => {
      const messages = restricted(await lint(vue('<div class="text-gray-500 bg-gray-700 dark:bg-gray-800 border-gray-900" />'), 'a.vue'))

      expect(messages).toEqual([
        expect.stringContaining('Use a semantic token instead: `text-dimmed`'),
        expect.stringContaining('Use a semantic token instead: `bg-default`, `bg-muted` or `bg-elevated`.'),
        expect.stringContaining('Use a semantic token instead: `bg-default`, `bg-muted` or `bg-elevated`.'),
        expect.stringContaining('Use a semantic token instead: `border-default` or `border-muted`.')
      ])
      expect(messages.join()).not.toMatch(/(?:bg|border)-accented/)
    })

    it('does not make up a `ring-offset-*` token: there is none', async () => {
      const messages = restricted(await lint(vue('<div class="ring-offset-gray-100 ring-offset-slate-300" />'), 'a.vue'))

      expect(messages).toEqual([
        expect.stringContaining('the `color` prop of the component'),
        expect.stringContaining('the `color` prop of the component')
      ])
      expect(messages.join()).not.toContain('ring-offset-default')
    })

    it('suggests the brand color measured closest to a hue and drops the shade', async () => {
      const messages = restricted(await lint(vue('<div class="bg-red-500/20 text-green-600 border-orange-400 from-blue-500 text-violet-500 bg-cyan-500" />'), 'a.vue'))

      expect(messages).toEqual([
        expect.stringContaining('use `bg-alert/20` instead'),
        expect.stringContaining('use `text-success` instead'),
        expect.stringContaining('use `border-warning` instead'),
        expect.stringContaining('use `from-primary` instead'),
        expect.stringContaining('use `text-ai` instead'),
        expect.stringContaining('use `bg-primary` instead')
      ])
    })

    it('falls back to the full list for a hue without a brand color', async () => {
      const messages = restricted(await lint(vue('<div class="text-fuchsia-500 text-emerald-500" />'), 'a.vue'))

      expect(messages).toEqual([
        expect.stringContaining('the `color` prop of the component'),
        expect.stringContaining('the `color` prop of the component')
      ])
    })

    it('flags hardcoded colors', async () => {
      const messages = restricted(await lint(vue('<div class="bg-[#fff] text-[rgb(1,2,3)]" />'), 'a.vue'))

      expect(messages).toHaveLength(2)
      expect(messages[0]).toContain('hardcodes a color')
    })

    it('leaves the tokens of the design system alone', async () => {
      const messages = restricted(await lint(vue('<div class="text-description text-legend text-label text-muted text-dimmed bg-default bg-muted bg-elevated bg-accented border-default border-muted ring-accented divide-default text-primary bg-alert text-white bg-black bg-transparent" />'), 'a.vue'))

      expect(messages).toEqual([])
    })

    it('checks the `b24ui` prop, `<B24Theme>` and the app config, not the `size` slots', async () => {
      const themed = restricted(await lint(vue('<B24Card :b24ui="{ body: \'text-gray-500\' }" /><B24Theme :b24ui="{ card: { body: \'bg-gray-100\' } }" :props="{ card: { b24ui: { root: \'text-gray-900\' } } }" />'), 'a.vue'))
      expect(themed).toEqual([
        expect.stringContaining('`text-description`'),
        expect.stringContaining('`bg-muted`'),
        expect.stringContaining('`text-label`')
      ])

      const appConfig = restricted(await lint('export default defineAppConfig({ b24ui: { button: { slots: { base: \'text-gray-500\', leadingAvatarSize: \'text-gray-500\' } } } })', 'app.config.ts'))
      expect(appConfig).toEqual([expect.stringContaining('`text-description`')])

      const plugin = restricted(await lint('bitrix24UIPluginVite({ b24ui: { prose: { p: { slots: { base: \'text-gray-500\' } } } } })', 'vite.config.ts'))
      expect(plugin).toEqual([expect.stringContaining('`text-description`')])
    })

    it('can be turned off or made an error', async () => {
      const code = vue('<div class="text-gray-500" />')

      const off = await lint(code, 'a.vue', { rules: { 'no-palette-colors': 'off' } })
      expect(restricted(off)).toEqual([])

      const error = await lint(code, 'a.vue', { rules: { 'no-palette-colors': 'error' } })
      expect(error.find(m => m.ruleId === 'better-tailwindcss/no-restricted-classes')?.severity).toBe(2)
    })
  })

  describe('other rules', () => {
    it('warns about conflicting classes', async () => {
      const messages = await lint(vue('<div class="p-2 p-4" />'), 'a.vue')

      expect(messages.map(m => m.ruleId)).toContain('better-tailwindcss/no-conflicting-classes')
    })

    it('does not report unknown classes unless asked, and honours `ignore`', async () => {
      const code = vue('<div class="my-hook" />')

      expect(await lint(code, 'a.vue')).toEqual([])
      expect((await lint(code, 'a.vue', { rules: { 'no-unknown-classes': 'warn' } })).map(m => m.ruleId)).toContain('better-tailwindcss/no-unknown-classes')
      expect(await lint(code, 'a.vue', { rules: { 'no-unknown-classes': 'warn' }, ignore: ['^my-hook$'] })).toEqual([])
    })

    it('leaves the physical inline axis alone until `enforce-logical-properties` is on', async () => {
      const code = vue('<div class="ml-2" />')

      expect(await lint(code, 'a.vue')).toEqual([])
      expect((await lint(code, 'a.vue', { rules: { 'enforce-logical-properties': 'warn' } })).map(m => m.ruleId)).toContain('better-tailwindcss/enforce-logical-properties')
    })

    it('preserves centering and block-axis utilities with a trailing important modifier', async () => {
      const code = vue('<div class="left-1/2! md:hover:right-1/2! border-t! rounded-b! left-4!" />')
      const messages = await lint(code, 'a.vue', { rules: { 'enforce-logical-properties': 'warn', 'no-conflicting-classes': 'off' } })

      // only `left-4!` has a logical name; the ignored ones must not be reported
      expect(messages.map(m => m.message)).toEqual([expect.stringContaining('inset-s-4!')])
    })
  })

  describe('suggested tokens exist', () => {
    const GRAYS = ['slate', 'gray', 'zinc', 'stone', 'neutral', 'taupe', 'mauve', 'mist', 'olive']
    const HUES = ['red', 'orange', 'amber', 'yellow', 'lime', 'green', 'emerald', 'teal', 'cyan', 'sky', 'blue', 'indigo', 'violet', 'purple', 'fuchsia', 'pink', 'rose']
    const SHADES = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950]
    const UTILITIES = ['text', 'bg', 'border', 'border-t', 'divide', 'ring', 'ring-offset']

    let suggested: { utility: string, name: string, message: string }[]
    let generic: string[]

    beforeAll(async () => {
      const classes = UTILITIES.flatMap(utility => [
        ...GRAYS.slice(0, 2).flatMap(gray => [`${utility}-${gray}`, ...SHADES.flatMap(shade => [`${utility}-${gray}-${shade}`, `dark:${utility}-${gray}-${shade}`])]),
        ...HUES.map(hue => `${utility}-${hue}-500`)
      ])
      const messages = restricted(await lint(vue(`<div class="${classes.join(' ')}" />`), 'a.vue'))

      suggested = []
      generic = []
      for (const message of messages) {
        for (const [, token] of message.matchAll(/`((?:[a-z]+:)*(?:text|bg|border(?:-[a-z]+)?|divide|ring-offset|ring|from)-[a-z-]+(?:\/\d+)?)`/g)) {
          const [, utility, name] = token!.replace(/^(?:[a-z]+:)*/, '').replace(/\/\d+$/, '').match(/^(text|bg|border(?:-[a-z]+)?|divide|ring-offset|ring|from)-([a-z-]+)$/)!
          suggested.push({ utility: utility!, name: name!, message })
        }
        for (const [, list] of message.matchAll(/brand color \(([^)]*)\)/g)) {
          generic.push(...[...list!.matchAll(/`([a-z-]+)`/g)].map(m => m[1]!).filter(name => !name.includes('-') && !/^(?:text|bg|border)$/.test(name)))
        }
      }
    })

    it('collects something to check', () => {
      expect(suggested.length).toBeGreaterThan(100)
      expect(new Set(suggested.map(s => s.name))).toEqual(new Set(['dimmed', 'muted', 'description', 'legend', 'label', 'default', 'elevated', 'accented', 'alert', 'warning', 'success', 'primary', 'ai']))
    })

    it('every semantic token is declared in the `@theme` of `index.css`', () => {
      const semantic = suggested.filter(s => !brandColors.has(s.name) || s.name in { default: 1, muted: 1, accented: 1 })
      expect(semantic.length).toBeGreaterThan(50)

      for (const { utility, name } of semantic) {
        const namespace = NAMESPACES[utility.replace(/^(border)-.*/, '$1')]
        expect(namespace, `${utility}-${name}`).toBeDefined()
        expect(themeTokens(namespace!), `\`${utility}-${name}\` is not in the @theme of src/runtime/sources.css`).toContain(name)
      }
    })

    it('every brand color is declared in `colors.css`', () => {
      for (const name of ['alert', 'warning', 'success', 'primary', 'ai', ...generic]) {
        expect(brandColors, `--color-${name}`).toContain(name)
      }
    })
  })
  describe('generated shade table', () => {
    it('is what `scripts/eslint-shades.mjs` computes from the stylesheets', () => {
      // The colors are read from `colors.css`, Tailwind's `theme.css` and the contexts of the air tokens:
      // change one of them and this goes red until `node scripts/eslint-shades.mjs` is run again
      const computed = computeShades()

      expect(SHADE_TOKENS).toEqual(computed.shades)
      expect(HUE_TOKENS).toEqual(computed.hues)
      expect(readFileSync(join(root, 'src/utils/eslint-shades.ts'), 'utf-8')).toBe(render(computed))
    })

    it('measures the air palettes, not Tailwind\'s', () => {
      // `gray-700` is #838c95 here and #374151 in Tailwind: a table built from Tailwind's hex advised `text-label`
      expect(SHADE_TOKENS.text!.light.gray![700]).toEqual(['dimmed'])
      expect(SHADE_TOKENS.text!.light.gray![900]).toEqual(['muted', 'description', 'label'])
      expect(SHADE_TOKENS.bg!.light.gray![50]).toEqual(['muted'])
      // a mid gray is no token's neighbour in the dark context
      expect(SHADE_TOKENS.bg!.dark.gray![800]).toBeUndefined()
    })
  })

  describe('long classes', () => {
    // `(?:\S*:)?` before and after `dark:` backtracked quadratically: 20 KB of `:` took seconds
    const restrict = () => {
      const config = b24ui({ entryPoint })[0]!
      const [, options] = config.rules!['better-tailwindcss/no-restricted-classes'] as [string, { restrict: { pattern: string }[] }]
      return options.restrict.map(r => new RegExp(r.pattern))
    }
    const SIZE = 20_000
    const inputs = {
      colons: ':'.repeat(SIZE),
      variants: `${'a:'.repeat(SIZE / 2)}text-gray-900x`,
      dark: `${'dark:'.repeat(SIZE / 5)}text-gray-9`,
      edgeDark: `${'edge-dark:'.repeat(SIZE / 10)}bg-`,
      plain: 'x'.repeat(SIZE)
    }

    for (const [label, input] of Object.entries(inputs)) {
      it(`tests a ${SIZE / 1000} KB class (${label}) against every pattern in under 50 ms`, () => {
        const patterns = restrict()
        const start = performance.now()
        for (const pattern of patterns) {
          pattern.test(input)
        }

        expect(performance.now() - start).toBeLessThan(50)
      })
    }
  })

  describe('registersESLintConfig', () => {
    it('sees the plugin and this package\'s own config', () => {
      expect(registersESLintConfig('import tw from \'eslint-plugin-better-tailwindcss\'', packageName)).toBe(true)
      expect(registersESLintConfig('import { x } from "eslint-plugin-better-tailwindcss/defaults"', packageName)).toBe(true)
      expect(registersESLintConfig(`import b24ui from '${packageName}/eslint'`, packageName)).toBe(true)
      expect(registersESLintConfig(`export default (await import('${packageName}/eslint')).default`, packageName)).toBe(true)
    })

    it('leaves alone a config that has neither, or only mentions them in a comment', () => {
      expect(registersESLintConfig('export default []', packageName)).toBe(false)
      expect(registersESLintConfig(`import ui from '${packageName}'`, packageName)).toBe(false)
      expect(registersESLintConfig('// import tw from \'eslint-plugin-better-tailwindcss\'\n/* import b from \'' + packageName + '/eslint\' */', packageName)).toBe(false)
    })

    it('is not blinded by a glob whose `/*` looks like the start of a comment', () => {
      const code = `export default [{ files: ['**/*.vue', 'eslint-plugin-better-tailwindcss', '**/*.ts'] }]`

      expect(registersESLintConfig(code, packageName)).toBe(true)
      // and a real comment after such a glob is still a comment
      expect(registersESLintConfig(`export default [{ files: ['**/*.vue'] }] // 'eslint-plugin-better-tailwindcss'`, packageName)).toBe(false)
    })
  })

  describe('package manifest', () => {
    const pkg = JSON.parse(readFileSync(join(root, 'package.json'), 'utf-8'))

    it('exports `./eslint` with its types', () => {
      expect(pkg.exports['./eslint']).toEqual({ types: './dist/eslint.d.mts', import: './dist/eslint.mjs' })
      expect(pkg.typesVersions['*'].eslint).toEqual(['./dist/eslint.d.mts'])
    })

    it('declares the plugin and `eslint` as optional peers: the config imports one and its types the other', () => {
      for (const peer of ['eslint', 'eslint-plugin-better-tailwindcss']) {
        expect(pkg.peerDependencies[peer], peer).toBeTypeOf('string')
        expect(pkg.peerDependenciesMeta[peer], peer).toEqual({ optional: true })
      }
    })
  })
})
