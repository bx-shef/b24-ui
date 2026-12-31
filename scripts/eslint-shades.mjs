#!/usr/bin/env node
// Generates `src/utils/eslint-shades.ts`: for every shade of a neutral palette, the design-system token
// of the same utility that is closest to it in OKLab, in the light context and under `dark:`.
//
//   node scripts/eslint-shades.mjs           writes src/utils/eslint-shades.ts
//   node scripts/eslint-shades.mjs --check   exits 1 when the file is stale
//
// The colors are read, not typed in:
//   - the air palettes (`gray`, `slate`, `base`) and the hues Bitrix24 UI overrides: `colors.css`;
//   - every other palette: Tailwind's own `theme.css`;
//   - the tokens: the `@theme` of `src/runtime/sources.css`, resolved through the variables of
//     `003_b24_context_light.css` (light) and `004_b24_context_dark.css` (dark).
// `test/utils/eslint-config.spec.ts` runs `computeShades()` and compares it with the committed file,
// so a changed color turns the test red until this script is run again.
import { readFileSync, writeFileSync } from 'node:fs'

// Run from the repository root, the way `pnpm` and the specs do
const root = `${process.cwd()}/`
const read = path => readFileSync(`${root}${path}`, 'utf-8')

/** A token further than this (Euclidean distance in OKLab) from a shade is not "close": the rule suggests none. */
export const MAX_DISTANCE = 0.05
/** Tokens within this of the best one are suggested together. */
export const TIE = 0.005

export const GRAYS = ['slate', 'gray', 'zinc', 'stone', 'neutral', 'taupe', 'mauve', 'mist', 'olive', 'base']
export const HUES = ['red', 'orange', 'amber', 'yellow', 'lime', 'green', 'emerald', 'teal', 'cyan', 'sky', 'blue', 'indigo', 'violet', 'purple', 'fuchsia', 'pink', 'rose']
const TAILWIND_SHADES = [50, 100, 200, 300, 400, 500, 600, 700, 800, 900, 950]

/** The tokens each utility can suggest. `accented` of `bg` and `border` is the blue accent, not a gray. */
export const FAMILIES = {
  text: { namespace: 'text-color', tokens: ['dimmed', 'muted', 'description', 'label'] },
  bg: { namespace: 'background-color', tokens: ['default', 'muted', 'elevated'] },
  border: { namespace: 'border-color', tokens: ['default', 'muted'] },
  divide: { namespace: 'divide-color', tokens: ['default', 'muted', 'accented'] },
  ring: { namespace: 'ring-color', tokens: ['default', 'muted', 'accented'] }
}

/** The brand colors a hue can be suggested as. */
export const BRANDS = ['alert', 'warning', 'success', 'primary', 'ai']

// --- color math ---

function srgbToLinear(c) {
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
}

function lab(l, a, b) {
  return { L: l, a, b }
}

function fromHex(hex) {
  let h = hex.replace('#', '')
  if (h.length === 3) h = [...h].map(c => c + c).join('')
  const [r, g, b] = [0, 2, 4].map(i => srgbToLinear(Number.parseInt(h.slice(i, i + 2), 16) / 255))
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  return lab(
    0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s
  )
}

function fromOklch(value) {
  const m = value.match(/oklch\(\s*([\d.]+)(%?)\s+([\d.]+)\s+([\d.]+|none)/)
  const l = m[2] ? Number(m[1]) / 100 : Number(m[1])
  const c = Number(m[3])
  const h = m[4] === 'none' ? 0 : Number(m[4])
  return lab(l, c * Math.cos(h * Math.PI / 180), c * Math.sin(h * Math.PI / 180))
}

function parseColor(value) {
  const v = value.trim()
  if (v.startsWith('oklch(')) return fromOklch(v)
  if (/^#[0-9a-f]{3}$|^#[0-9a-f]{6}$/i.test(v)) return fromHex(v)
  return undefined
}

const distance = (x, y) => Math.hypot(x.L - y.L, x.a - y.a, x.b - y.b)

// --- reading the stylesheets ---

const declarations = css => [...css.matchAll(/(--[\w-]+)\s*:([^;]+);/g)].map(m => [m[1], m[2].trim()])

function palette(css, name) {
  const out = {}
  for (const [prop, value] of declarations(css)) {
    const m = prop.match(new RegExp(`^--color-${name}-(\\d+)$`))
    const color = m && parseColor(value)
    if (color) out[Number(m[1])] = color
  }
  return out
}

/** The variables of one context file, the last declaration winning, with `var()` chains followed. */
function resolver(css) {
  const vars = Object.fromEntries(declarations(css))
  const resolve = (name, seen = []) => {
    const value = vars[name]
    if (value === undefined || seen.includes(name)) return undefined
    const ref = value.match(/^var\(\s*(--[\w-]+)\s*\)$/)
    return ref ? resolve(ref[1], [...seen, name]) : value
  }
  return resolve
}

function loadTokens() {
  const themeBlock = read('src/runtime/sources.css').match(/@theme default inline \{([\s\S]*?)\n\}/)[1]
  const contexts = {
    light: resolver(read('src/runtime/air-design-tokens/003_b24_context_light.css')),
    dark: resolver(read('src/runtime/air-design-tokens/004_b24_context_dark.css'))
  }
  const tokens = {}
  for (const [family, { namespace, tokens: names }] of Object.entries(FAMILIES)) {
    tokens[family] = { light: {}, dark: {} }
    for (const name of names) {
      const ref = themeBlock.match(new RegExp(`--${namespace}-${name}:\\s*var\\((--[\\w-]+)\\)`))?.[1]
      if (!ref) throw new Error(`--${namespace}-${name} is not declared in the @theme of src/runtime/sources.css`)
      for (const mode of ['light', 'dark']) {
        const value = contexts[mode](ref)
        const color = value && parseColor(value)
        if (!color) throw new Error(`${ref} (${family}-${name}, ${mode}) does not resolve to an opaque color`)
        tokens[family][mode][name] = color
      }
    }
  }
  return tokens
}

function brandColors() {
  const css = read('src/runtime/air-design-tokens/tw-style/colors.css')
  const out = {}
  for (const name of BRANDS) {
    const value = declarations(css).find(([prop]) => prop === `--color-${name}`)?.[1]
    out[name] = parseColor(value)
    if (!out[name]) throw new Error(`--color-${name} is not in colors.css`)
  }
  return out
}

/** The closest tokens, best first, or none when even the best is out of range. Tokens of one color count once. */
function closest(color, candidates) {
  const ranked = Object.entries(candidates).map(([name, c]) => [name, distance(color, c)]).sort((x, y) => x[1] - y[1])
  const [, best] = ranked[0]
  if (best > MAX_DISTANCE) return []
  return ranked.filter(([, d]) => d - best <= TIE && d <= MAX_DISTANCE).map(([name]) => name)
}

export function computeShades() {
  const air = read('src/runtime/air-design-tokens/tw-style/colors.css')
  const tailwind = read('node_modules/tailwindcss/theme.css')
  const tokens = loadTokens()

  const shades = {}
  for (const family of Object.keys(FAMILIES)) {
    shades[family] = { light: {}, dark: {} }
    for (const gray of GRAYS) {
      const fromAir = palette(air, gray)
      const colors = Object.keys(fromAir).length ? fromAir : palette(tailwind, gray)
      for (const mode of ['light', 'dark']) {
        const entries = {}
        for (const shade of Object.keys(colors).map(Number).sort((x, y) => x - y)) {
          // Tailwind's own palettes have the eleven standard shades, the air ones carry more
          if (!Object.keys(fromAir).length && !TAILWIND_SHADES.includes(shade)) continue
          const names = closest(colors[shade], tokens[family][mode])
          if (names.length) entries[shade] = names
        }
        if (Object.keys(entries).length) shades[family][mode][gray] = entries
      }
    }
  }

  // A hue is suggested as the brand color nearest to the hue's 500, wherever that comes from
  const brands = brandColors()
  const hues = {}
  for (const hue of HUES) {
    const fromAir = palette(air, hue)
    const color = fromAir[500] ?? palette(tailwind, hue)[500]
    const [name, d] = Object.entries(brands).map(([n, c]) => [n, distance(color, c)]).sort((x, y) => x[1] - y[1])[0]
    if (d <= HUE_MAX_DISTANCE) hues[hue] = name
  }
  return { shades, hues }
}

export const HUE_MAX_DISTANCE = 0.12

const HEADER = `// Generated by \`node scripts/eslint-shades.mjs\`, do not edit: the token closest to each shade of a neutral palette
// (OKLab distance, tokens within ${TIE} of the best listed together, nothing beyond ${MAX_DISTANCE}), and the brand color
// closest to each hue (nothing beyond ${HUE_MAX_DISTANCE}). \`test/utils/eslint-config.spec.ts\` fails when it is stale.

export type Shades = Record<string, Record<number, string[]>>
`

export function render({ shades, hues }) {
  const lines = [HEADER]
  lines.push('/** Token names by utility, mode, palette and shade. */')
  lines.push('export const SHADE_TOKENS: Record<string, Record<\'light\' | \'dark\', Shades>> = {')
  const families = Object.keys(shades)
  families.forEach((family, fi) => {
    lines.push(`  ${family}: {`)
    for (const mode of ['light', 'dark']) {
      lines.push(`    ${mode}: {`)
      const palettes = Object.keys(shades[family][mode])
      palettes.forEach((p, pi) => {
        const entries = Object.entries(shades[family][mode][p]).map(([shade, names]) => `${shade}: [${names.map(name => `'${name}'`).join(', ')}]`)
        lines.push(`      ${p}: { ${entries.join(', ')} }${pi < palettes.length - 1 ? ',' : ''}`)
      })
      lines.push(`    }${mode === 'light' ? ',' : ''}`)
    }
    lines.push(`  }${fi < families.length - 1 ? ',' : ''}`)
  })
  lines.push('}', '', '/** The brand color of each hue that has one. */')
  lines.push('export const HUE_TOKENS: Record<string, string> = {')
  const hueEntries = Object.entries(hues)
  hueEntries.forEach(([hue, name], i) => lines.push(`  ${hue}: '${name}'${i < hueEntries.length - 1 ? ',' : ''}`))
  lines.push('}', '')
  return lines.join('\n')
}

export const OUTPUT = 'src/utils/eslint-shades.ts'

if (process.argv[1]?.endsWith('scripts/eslint-shades.mjs')) {
  const text = render(computeShades())
  if (process.argv.includes('--check')) {
    if (read(OUTPUT) !== text) {
      console.error(`${OUTPUT} is stale, run \`node scripts/eslint-shades.mjs\``)
      process.exit(1)
    }
  } else {
    writeFileSync(`${root}${OUTPUT}`, text)
    console.log(`wrote ${OUTPUT}`)
  }
}
