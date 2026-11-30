/**
 * Default icons
 * ---
 * Icons are Iconify names of the `bx24` collection (`@bxshefby/icons-json`), `i-bx24-<set>-<name>`.
 * Look a name up with `npx @bxshefby/icons-migrate lookup <set>/<Component>`.
 * @link https://bitrix24.github.io/b24icons/
 * Both pages below inline this file's `export default` so readers can see every
 * overridable role. Keeping them in step is enforced, not remembered — add a
 * role here and `test/utils/icons-docs.spec.ts` fails until both list it.
 * @memo sync with docs/content/docs/1.getting-started/6.integrations/1.icons/1.nuxt.md
 * @memo sync with docs/content/docs/1.getting-started/6.integrations/1.icons/2.vue.md
 */

import { h } from 'vue'
import type { IconProp } from '../types/icons'

// Inline brand icons — kept here until they ship in @bitrix24/b24icons-vue.
const CursorIcon: IconProp = () => h('svg', {
  'xmlns': 'http://www.w3.org/2000/svg',
  'viewBox': '0 0 24 24',
  'aria-hidden': 'true',
  'data-slot': 'icon'
}, [
  h('path', {
    fill: 'currentColor',
    d: 'M11.503.131L1.891 5.678a.84.84 0 0 0-.42.726v11.188c0 .3.162.575.42.724l9.609 5.55a1 1 0 0 0 .998 0l9.61-5.55a.84.84 0 0 0 .42-.724V6.404a.84.84 0 0 0-.42-.726L12.497.131a1.01 1.01 0 0 0-.996 0M2.657 6.338h18.55c.263 0 .43.287.297.515L12.23 22.918c-.062.107-.229.064-.229-.06V12.335a.59.59 0 0 0-.295-.51l-9.11-5.257c-.109-.063-.064-.23.061-.23'
  })
])

const WindsurfIcon: IconProp = () => h('svg', {
  'xmlns': 'http://www.w3.org/2000/svg',
  'viewBox': '0 0 24 24',
  'aria-hidden': 'true',
  'data-slot': 'icon'
}, [
  h('path', {
    fill: 'currentColor',
    d: 'M23.55 5.067a2.177 2.177 0 0 0-2.18 2.177v4.867a1.77 1.77 0 0 1-1.76 1.76a1.82 1.82 0 0 1-1.472-.766l-4.971-7.1a2.2 2.2 0 0 0-1.81-.942c-1.134 0-2.154.964-2.154 2.153v4.896c0 .972-.797 1.76-1.76 1.76c-.57 0-1.136-.287-1.472-.766L.408 5.16A.224.224 0 0 0 0 5.288v4.245c0 .215.066.423.188.6l5.475 7.818c.324.462.8.805 1.351.93a2.164 2.164 0 0 0 2.645-2.098V11.89c0-.972.787-1.76 1.76-1.76h.002a1.8 1.8 0 0 1 1.472.766l4.972 7.1a2.172 2.172 0 0 0 3.96-1.212v-4.895a1.76 1.76 0 0 1 1.76-1.76h.195a.22.22 0 0 0 .22-.22V5.287a.22.22 0 0 0-.22-.22Z'
  })
])

const ClaudeIcon: IconProp = () => h('svg', {
  'xmlns': 'http://www.w3.org/2000/svg',
  'viewBox': '0 0 24 24',
  'aria-hidden': 'true',
  'data-slot': 'icon'
}, [
  h('path', {
    fill: 'currentColor',
    d: 'm4.7144 15.9555 4.7174-2.6471.079-.2307-.079-.1275h-.2307l-.7893-.0486-2.6956-.0729-2.3375-.0971-2.2646-.1214-.5707-.1215-.5343-.7042.0546-.3522.4797-.3218.686.0608 1.5179.1032 2.2767.1578 1.6514.0972 2.4468.255h.3886l.0546-.1579-.1336-.0971-.1032-.0972L6.973 9.8356l-2.55-1.6879-1.3356-.9714-.7225-.4918-.3643-.4614-.1578-1.0078.6557-.7225.8803.0607.2246.0607.8925.686 1.9064 1.4754 2.4893 1.8336.3643.3035.1457-.1032.0182-.0728-.164-.2733-1.3539-2.4467-1.445-2.4893-.6435-1.032-.17-.6194c-.0607-.255-.1032-.4674-.1032-.7285L6.287.1335 6.6997 0l.9957.1336.419.3642.6192 1.4147 1.0018 2.2282 1.5543 3.0296.4553.8985.2429.8318.091.255h.1579v-.1457l.1275-1.706.2368-2.0947.2307-2.6957.0789-.7589.3764-.9107.7468-.4918.5828.2793.4797.686-.0668.4433-.2853 1.8517-.5586 2.9021-.3643 1.9429h.2125l.2429-.2429.9835-1.3053 1.6514-2.0643.7286-.8196.85-.9046.5464-.4311h1.0321l.759 1.1293-.34 1.1657-1.0625 1.3478-.8804 1.1414-1.2628 1.7-.7893 1.36.0729.1093.1882-.0183 2.8535-.607 1.5421-.2794 1.8396-.3157.8318.3886.091.3946-.3278.8075-1.967.4857-2.3072.4614-3.4364.8136-.0425.0304.0486.0607 1.5482.1457.6618.0364h1.621l3.0175.2247.7892.522.4736.6376-.079.4857-1.2142.6193-1.6393-.3886-3.825-.9107-1.3113-.3279h-.1822v.1093l1.0929 1.0686 2.0035 1.8092 2.5075 2.3314.1275.5768-.3218.4554-.34-.0486-2.2039-1.6575-.85-.7468-1.9246-1.621h-.1275v.17l.4432.6496 2.3436 3.5214.1214 1.0807-.17.3521-.6071.2125-.6679-.1214-1.3721-1.9246L14.38 17.959l-1.1414-1.9428-.1397.079-.674 7.2552-.3156.3703-.7286.2793-.6071-.4614-.3218-.7468.3218-1.4753.3886-1.9246.3157-1.53.2853-1.9004.17-.6314-.0121-.0425-.1397.0182-1.4328 1.9672-2.1796 2.9446-1.7243 1.8456-.4128.164-.7164-.3704.0667-.6618.4008-.5889 2.386-3.0357 1.4389-1.882.929-1.0868-.0062-.1579h-.0546l-6.3385 4.1164-1.1293.1457-.4857-.4554.0608-.7467.2307-.2429 1.9064-1.3114Z'
  })
])

export default {
  arrowLeft: 'i-bx24-actions-arrow-to-the-left',
  arrowRight: 'i-bx24-actions-arrow-to-the-right',
  check: 'i-bx24-outline-check-l',
  chevronDoubleLeft: 'i-bx24-actions-double-chevrons-left',
  chevronDoubleRight: 'i-bx24-actions-double-chevrons-right',
  chevronDown: 'i-bx24-outline-chevron-down-l',
  chevronLeft: 'i-bx24-outline-chevron-left-l',
  chevronRight: 'i-bx24-outline-chevron-right-l',
  chevronUp: 'i-bx24-outline-chevron-top-l',
  close: 'i-bx24-outline-cross-m',
  ellipsis: 'i-bx24-button-dots-black',
  external: 'i-bx24-outline-go-to-l',
  eye: 'i-bx24-outline-observer',
  eyeOff: 'i-bx24-outline-crossed-eye',
  file: 'i-bx24-outline-file',
  folder: 'i-bx24-outline-folder',
  folderOpen: 'i-bx24-solid-folder',
  loading: 'i-bx24-animated-loader-wait',
  refresh: 'i-bx24-actions-refresh-6',
  minus: 'i-bx24-actions-minus-30',
  plus: 'i-bx24-actions-plus-30',
  search: 'i-bx24-main-search-2',
  upload: 'i-bx24-outline-upload-file',
  system: 'i-bx24-outline-screen',
  light: 'i-bx24-outline-sun',
  dark: 'i-bx24-outline-moon',
  hash: 'i-bx24-outline-tag',
  warning: 'i-bx24-main-warning',
  tip: 'i-bx24-outline-idea-lamp',
  info: 'i-bx24-outline-info-circle',
  // this for error
  caution: 'i-bx24-outline-alert',
  copyCheck: 'i-bx24-outline-circle-check',
  success: 'i-bx24-outline-circle-check',
  copy: 'i-bx24-outline-copy',
  imSend: 'i-bx24-main-send',
  arrowDown: 'i-bx24-outline-arrow-down-l',
  arrowUp: 'i-bx24-outline-arrow-top-l',
  stop: 'i-bx24-outline-stop-l',
  star: 'i-bx24-outline-favorite',
  reload: 'i-bx24-outline-refresh',
  drag: 'i-bx24-outline-drag-l',
  menu: 'i-bx24-outline-hamburger-menu',
  panelClose: 'i-bx24-outline-close-chat',
  panelOpen: 'i-bx24-outline-open-chat',
  edit: 'i-bx24-outline-edit-l',
  trash: 'i-bx24-outline-trashcan',
  // Named icons exposed to markdown authors via `iconName`
  // (ProseCallout, ProsePrompt, page header / hero CTAs, dropdown actions, ...)
  GitHubIcon: 'i-bx24-social-github', // GitHub repository / source link
  NuxtIcon: 'i-bx24-file-type-nuxt', // Nuxt-specific docs / framework references
  Bitrix24Icon: 'i-bx24-common-service-bitrix24', // Bitrix24 brand link
  MdnwebdocsIcon: 'i-bx24-social-mdnwebdocs', // MDN documentation references
  MdnWebDocIcon: 'i-bx24-social-mdnwebdocs', // legacy alias used in many ::callout blocks
  InfoCircleIcon: 'i-bx24-outline-info-circle', // generic info / about link
  DemonstrationOnIcon: 'i-bx24-outline-demonstration-on', // demo / playground / showcase
  DesignIcon: 'i-bx24-outline-design', // "Edit this page" entry point
  FavoriteIcon: 'i-bx24-outline-favorite', // "Star on GitHub" / favorite CTA
  MoreMIcon: 'i-bx24-outline-more-m', // dropdown menu trigger
  AiStarsIcon: 'i-bx24-outline-ai-stars', // AI / chat entry points (e.g. the Chat components category)
  EncloseTextInCodeTagIcon: 'i-bx24-editor-enclose-text-in-code-tag', // source / "View code" CTA
  PlayLIcon: 'i-bx24-outline-play-l', // "Try it" / playground / REPL CTA
  CursorIcon, // Cursor IDE — open prompt in app
  WindsurfIcon, // Windsurf IDE — open prompt in app
  ClaudeIcon // Claude Code — open prompt in app
}
