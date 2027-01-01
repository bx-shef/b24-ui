import { resolve } from 'pathe'
import type { Linter } from 'eslint'
import betterTailwindcss from 'eslint-plugin-better-tailwindcss'
import { getDefaultSelectors } from 'eslint-plugin-better-tailwindcss/defaults'
import type { Bitrix24UIESLintOptions } from './utils/eslint'
import { HUE_TOKENS, SHADE_TOKENS } from './utils/eslint-shades'

export type { Bitrix24UIESLintOptions }

// Tailwind's neutral palettes, which Bitrix24 UI does not alias: `neutral` is one of them
const GRAYS = ['slate', 'gray', 'zinc', 'stone', 'neutral', 'taupe', 'mauve', 'mist', 'olive']
// Neutral palette of the air design system, `bg-base-50`. Only with a shade: `text-base` is a font size
const SHADED_GRAYS = ['base']
const HUES = ['red', 'orange', 'amber', 'yellow', 'lime', 'green', 'emerald', 'teal', 'cyan', 'sky', 'blue', 'indigo', 'violet', 'purple', 'fuchsia', 'pink', 'rose']

const COLOR_UTILITY = '(?:bg|text|border(?:-[xytrblse]|-bs|-be)?|ring(?:-offset)?|outline|divide|fill|stroke|from|via|to|shadow|inset-shadow|inset-ring|decoration|accent|caret|placeholder)'

// The `dark:` variant, and `edge-dark:`, which is a dark context too (`custom-variant` in `runtime/sources.css`)
const DARK = '(?:dark|edge-dark)'
// Variants of a class, `md:hover:`. Each segment is delimited by `:` and cannot contain one, so the group
// has one way to match and a long class costs a linear scan, where `(?:\S*:)?` backtracked quadratically
const VARIANTS = '(?:[^\\s:]*:)*'
// The variants before a `dark:`, up to the first one: the split point is unique
const VARIANTS_BEFORE_DARK = `(?:(?!${DARK}:)[^\\s:]*:)*`
const MODIFIER = '(?:\\/\\S+)?!?'
const GRAY_COLOR = `(?:${GRAYS.join('|')})(?:-\\d{2,3})?|(?:${SHADED_GRAYS.join('|')})-\\d{2,3}`
// A class with its variants, `md:hover:bg-red-500/50`
const CLASS = (utility: string, color: string) => `^${VARIANTS}!?-?(${utility})-(?:${color})${MODIFIER}$`

// The utilities that read each family of tokens
const UTILITIES: Record<string, string> = {
  text: 'text',
  bg: 'bg',
  border: 'border(?:-[xytrblse]|-bs|-be)?',
  divide: 'divide',
  ring: 'ring'
}

// Every token a family has, for a shade none of them is close to. `accented` of `bg` and `border` is the
// blue accent of the design system, not a gray. `ring-offset-*` has no tokens at all
const GRAY_TOKENS: Record<string, string> = {
  text: '`text-dimmed`, `text-muted`, `text-description`, `text-legend` or `text-label`',
  bg: '`bg-default`, `bg-muted` or `bg-elevated`',
  border: '`border-default` or `border-muted`',
  divide: '`divide-default`, `divide-muted` or `divide-accented`',
  ring: '`ring-default`, `ring-muted` or `ring-accented`'
}

const GENERIC_HINT = 'a semantic token (`text-description`, `bg-elevated`, `border-default`, …), a brand color (`primary`, `success`, `warning`, `alert`, `ai`) or the `color` prop of the component'

/**
 * The patterns of one family and mode, the shades that share their tokens in one pattern:
 * `(?:gray-(?:300|320)|slate-250)`.
 */
function shadePatterns(palettes: Record<string, Record<number, string[]>>) {
  const groups = new Map<string, { tokens: string[], shades: Map<string, number[]> }>()
  for (const [palette, shades] of Object.entries(palettes)) {
    for (const [shade, tokens] of Object.entries(shades)) {
      const group = groups.get(tokens.join()) ?? { tokens, shades: new Map() }
      group.shades.set(palette, [...group.shades.get(palette) ?? [], Number(shade)])
      groups.set(tokens.join(), group)
    }
  }
  return [...groups.values()].map(({ tokens, shades }) => ({
    tokens,
    alternation: `(?:${[...shades].map(([palette, list]) => `${palette}-(?:${list.join('|')})`).join('|')})`
  }))
}

function paletteRestrictions() {
  const restrict: { pattern: string, message: string }[] = []

  // The token keeps the class's other variants and modifiers, `md:hover:text-gray-900/50` is `md:hover:text-label/50`
  for (const [family, utility] of Object.entries(UTILITIES)) {
    const modes = SHADE_TOKENS[family]!
    for (const { tokens, alternation } of shadePatterns(modes.dark)) {
      restrict.push({
        pattern: `^(${VARIANTS_BEFORE_DARK})${DARK}:(${VARIANTS})(!?)(${utility})-${alternation}(${MODIFIER})$`,
        message: `"$0" uses a raw palette color. In dark mode it's ${tokens.map(token => `\`$1$2$3$4-${token}$5\``).join(' or ')}. When its light mode class maps to the same token, use the token for both, it follows the color mode.`
      })
    }
    for (const { tokens, alternation } of shadePatterns(modes.light)) {
      restrict.push({
        pattern: `^(?!${VARIANTS}${DARK}:)(${VARIANTS})(!?)(${utility})-${alternation}(${MODIFIER})$`,
        message: `"$0" uses a raw palette color. Use ${tokens.map(token => `\`$1$2$3-${token}$4\``).join(' or ')} instead.`
      })
    }
  }
  for (const [family, tokens] of Object.entries(GRAY_TOKENS)) {
    restrict.push({
      pattern: CLASS(UTILITIES[family]!, GRAY_COLOR),
      message: `"$0" uses a raw palette color. Use a semantic token instead: ${tokens}.`
    })
  }
  restrict.push({
    pattern: CLASS(COLOR_UTILITY, GRAY_COLOR),
    message: `"$0" uses a raw palette color. Use ${GENERIC_HINT} instead.`
  })

  for (const hue of HUES) {
    const token = HUE_TOKENS[hue]
    restrict.push({
      pattern: `^(${VARIANTS}!?-?)(${COLOR_UTILITY})-${hue}(?:-\\d{2,3})?(${MODIFIER})$`,
      message: token
        ? `"$0" uses a raw palette color. \`${token}\` is the closest brand color, use \`$1$2-${token}$3\` instead.`
        : `"$0" uses a raw palette color. Use ${GENERIC_HINT} instead.`
    })
  }

  restrict.push({
    pattern: `^${VARIANTS}!?-?(${COLOR_UTILITY})-\\[(?:color:)?(?:#|rgba?\\(|hsla?\\(|oklch\\(|oklab\\().*$`,
    message: `"$0" hardcodes a color. Use ${GENERIC_HINT} instead.`
  })
  return restrict
}

// Only the inline axis: Tailwind's rule also maps `mt-*`, `top-*`, `w-*` and `size-*` to their block and inline names
const BLOCK_AXIS = [
  '(?:^|:)!?-?(?:min-|max-)?[wh]-',
  '(?:^|:)!?-?size-',
  '(?:^|:)!?-?(?:scroll-)?[mp][tb]-',
  '(?:^|:)!?-?(?:top|bottom)-',
  '(?:^|:)!?(?:border|rounded)-[tb](?:-|!?$)',
  // `left-1/2 -translate-x-1/2` centers: as `inset-s-1/2` it drifts off center in RTL
  '(?:^|:)!?-?(?:left|right)-1/2!?$'
]

// Match isChildProp in runtime/utils/childSize. fileSize is a CSS slot.
const CHILD_PROP = 'kbdsAccent|[\\w-]*(?:[Aa]vatar|[Bb]adge|[Cc]hip|[Kk]bds)Size'
const CSS_VALUES = `(?!.*\\.(?:${CHILD_PROP})(?:\\[|$)).*$`

// The `b24ui` of `app.config.ts` and of the Vite plugin. Only the paths that hold classes,
// minus the semantic slots which hold a size prop for a nested component.
const APP_CONFIG_MATCHERS = [
  { type: 'objectValues', path: `^b24ui\\.(?:prose\\.)?[\\w-]+\\.slots${CSS_VALUES}` },
  { type: 'objectValues', path: `^b24ui\\.(?:prose\\.)?[\\w-]+\\.variants${CSS_VALUES}` },
  { type: 'objectValues', path: `^b24ui\\.(?:prose\\.)?[\\w-]+\\.compoundVariants\\[\\d+\\]\\.class${CSS_VALUES}` }
]

// The `class` and `b24ui` keys every component and item takes, outside the templates: `items` with `{ class }`,
// `h(B24Button, { b24ui: { base } })`, the table `meta` with `{ class: { tr } }` and its columns with `meta.class.th`.
// Only one level under each, so the app config, which nests its own `b24ui`, stays out. The module options
// that hold a string are left out too, for a Nuxt config built in a variable. The keys of a conditional
// `class: { 'text-muted': active }` are classes as well, minus the table's `th`, `td` and `tr`.
const CLASS_MATCHERS = [
  { type: 'objectValues', path: `^(?:.*[.\\]])?(?:class|class\\.[\\w-]+|b24ui\\.(?!(?:prefix|tailwindPrefix|componentDetection|scanPackages|color|tokens|version|colorModeInitialValue|colorModeTypeLight|colorModeStorageKey|${CHILD_PROP})(?:\\[|$))[\\w-]+)(?:\\[\\d+\\])*$` },
  { type: 'objectKeys', path: '^(?:.*[.\\]])?class(?:\\[\\d+\\])*(?:\\.(?!(?:th|td|tr)$)\\w+|\\["[^"]+"\\])$' }
]

const SELECTORS = [
  ...getDefaultSelectors(),
  { kind: 'variable', name: '^.*$', match: CLASS_MATCHERS },
  // `ref([...])`, `computed(() => [...])`, `h()`, minus the callees of the app config and the module options
  { kind: 'callee', name: '^(?!(?:defineAppConfig|defineNuxtConfig|bitrix24UIPluginVite|use|b24ui)$).*$', match: [...CLASS_MATCHERS, { type: 'anonymousFunctionReturn', match: CLASS_MATCHERS }] },
  // `:items`, `:columns`, `:meta` and any other bound prop
  { kind: 'attribute', name: '^(?:v-bind:|:)(?!class$|b24ui$|props$).*$', match: CLASS_MATCHERS },
  // `:b24ui` on any component, `:b24ui` on `<B24Theme>`
  { kind: 'attribute', name: '^(?:v-bind:|:)b24ui$', match: [{ type: 'objectValues' }] },
  // `:props` on `<B24Theme>`, `{ button: { b24ui: { base } } }`
  { kind: 'attribute', name: '^(?:v-bind:|:)props$', match: [{ type: 'objectValues', path: '^[\\w-]+\\.b24ui\\..*$' }] },
  // `defineAppConfig({ b24ui })` and the default import of `@bxshefby/b24ui-nuxt/vite`, named as in the docs
  { kind: 'callee', name: '^(?:defineAppConfig|bitrix24UIPluginVite|use)$', match: APP_CONFIG_MATCHERS }
]

/**
 * Lints the Tailwind CSS classes of an app that uses Bitrix24 UI, in templates,
 * `:b24ui` objects, `<B24Theme>` the `class` and `b24ui` of items, and the `b24ui` of `app.config.ts`.
 *
 * ```ts
 * // eslint.config.mjs
 * import b24ui from '@bxshefby/b24ui-nuxt/eslint'
 *
 * export default [
 *   ...b24ui({ entryPoint: 'app/assets/css/main.css' })
 * ]
 * ```
 */
export default function b24ui(options: Bitrix24UIESLintOptions): Linter.Config[] {
  const entryPoint = resolve(options.entryPoint)
  const rules = {
    'no-unknown-classes': 'off',
    'no-palette-colors': 'warn',
    'no-conflicting-classes': 'warn',
    'enforce-logical-properties': 'off',
    ...options.rules
  } satisfies Bitrix24UIESLintOptions['rules']

  return [{
    name: 'b24ui/tailwindcss',
    files: options.files ?? ['**/*.vue', '**/*.{js,mjs,ts,mts,jsx,tsx}'],
    plugins: {
      'better-tailwindcss': betterTailwindcss as any
    },
    settings: {
      'better-tailwindcss': {
        entryPoint,
        selectors: SELECTORS
      }
    },
    rules: {
      'better-tailwindcss/no-unknown-classes': [rules['no-unknown-classes'], { ignore: options.ignore ?? [] }],
      'better-tailwindcss/no-restricted-classes': [rules['no-palette-colors'], { restrict: paletteRestrictions() }],
      'better-tailwindcss/no-conflicting-classes': rules['no-conflicting-classes'],
      'better-tailwindcss/enforce-logical-properties': [rules['enforce-logical-properties'], { ignore: BLOCK_AXIS }]
    }
  }]
}
