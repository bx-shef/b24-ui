import { defineTheme } from '../utils/theme'
/**
 * PageLogos
 * A list of logos or images to display on your pages.
 * ---
 * Ported from nuxt/ui v4 `src/runtime/theme/page-logos.ts`: the same slots and the
 * `marquee` variant. The title is 18px (`--ui-font-size-2xl`, upstream
 * `text-lg`) in the `outline` design content (upstream `text-highlighted`).
 */
export default defineTheme({
  slots: {
    root: 'relative overflow-hidden',
    title: 'b24ui-heading text-(length:--ui-font-size-2xl)/[normal] text-center font-[number:var(--b24ui-font-weight-heading,var(--ui-font-weight-semi-bold))] text-(--ui-color-design-outline-content)',
    logos: 'mt-10',
    logo: 'size-10 shrink-0'
  },
  variants: {
    marquee: {
      false: {
        logos: 'flex items-center shrink-0 justify-around gap-(--gap) [--gap:--spacing(16)]'
      }
    }
  }
})
