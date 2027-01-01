import { defineTheme } from '../utils/theme'
/**
 * ChangelogVersion
 * A customizable article to display in a changelog.
 * ---
 * Ported from nuxt/ui v4 `src/runtime/theme/changelog-version.ts`: the same slots and
 * the same `body`, `badge`, `to` and `hidden` variants. Upstream's colors are
 * `theme.colors` utilities; here they are air design tokens:
 * - text — the `outline` design surface content (title, secondary for the
 *   description), the date the outline secondary content, as the description;
 * - the footer rule and the timeline dot ring — `--ui-color-divider-default`;
 * - the dot centre — the `filled` (accent) design background, upstream's `primary`;
 * - the focus outline is the design focus token, not `primary`.
 *
 * The indicator column is `w-36` (upstream `w-32`): a Russian medium date
 * (`30 нояб. 2026 г.`) did not fit next to the dot and was truncated; the
 * timeline line in `changelog-versions.ts` moves with it (`start-36`).
 *
 * Sizes: title 22px (`--ui-font-size-3xl`, upstream `text-xl` 20px is not on
 * the air scale), description 16px, date 14px — the same as `BlogPost`.
 *
 * @see src/runtime/theme/blog-post.ts
 */
export default defineTheme({
  slots: {
    root: 'relative',
    container: 'flex flex-col mx-auto max-w-2xl',
    header: '',
    meta: 'flex items-center gap-3 mb-2',
    date: 'text-(length:--ui-font-size-md)/6 text-(--ui-color-design-outline-content-secondary) truncate',
    badge: '',
    title: 'b24ui-heading relative text-(length:--ui-font-size-3xl)/[normal] text-pretty font-[number:var(--b24ui-font-weight-heading,var(--ui-font-weight-semi-bold))] text-(--ui-color-design-outline-content)',
    description: 'text-(length:--ui-font-size-xl)/[normal] text-pretty text-(--ui-color-design-outline-content-secondary) mt-1',
    imageWrapper: 'relative overflow-hidden rounded-lg aspect-[16/9] mt-5 group/changelog-version-image',
    image: 'object-cover object-top w-full h-full',
    authors: 'flex flex-wrap gap-x-4 gap-y-1.5',
    footer: 'border-t border-(--ui-color-divider-default) pt-5 flex items-center justify-between',
    indicator: 'absolute start-0 top-0 w-36 hidden lg:flex items-center justify-end gap-3 min-w-0',
    dot: 'size-4 rounded-full bg-(--ui-color-bg-content-primary) ring ring-(--ui-color-divider-default) flex items-center justify-center my-1',
    dotInner: 'size-2 rounded-full bg-(--ui-color-design-filled-bg)'
  },
  variants: {
    body: {
      false: {
        footer: 'mt-5'
      }
    },
    badge: {
      false: {
        meta: 'lg:hidden'
      }
    },
    to: {
      true: {
        title: 'outline-(--ui-color-design-outline-focused-stroke) has-focus-visible:outline-[length:var(--b24ui-focus-width,2px)] rounded-xs transition',
        image: 'transform transition-transform ease-out motion-reduce:transition-none group-hover/changelog-version-image:scale-105 group-has-focus-visible/changelog-version-image:scale-105'
      }
    },
    hidden: {
      true: {
        date: 'lg:hidden'
      }
    }
  }
})
