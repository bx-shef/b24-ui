import { defineTheme } from '../utils/theme'
/**
 * PageAnchors
 * A list of anchors to be displayed in the page.
 * ---
 * Ported from nuxt/ui v4 `src/runtime/theme/page-anchors.ts`: the same slots and the
 * same `active` variant. Upstream's colors are `theme.colors` utilities; here
 * they are air design tokens:
 * - the active link — `--ui-color-accent-main-primary-alt-2`, the active
 *   colour `PageLinks` uses; its icon box — the `filled` design surface
 *   (upstream `bg-primary` / `text-inverted`);
 * - an inactive link — the plain no-accent content, the outline content on hover;
 *   its icon box — the `tinted-no-accent` surface, the `filled` one on hover;
 * - the focus outline is the design focus token, not `primary`.
 *
 * Sizes: 14px text (`--ui-font-size-md`, upstream `text-sm`).
 *
 * @see src/runtime/theme/page-links.ts
 */
export default defineTheme({
  slots: {
    root: '',
    list: '',
    item: 'relative',
    link: 'group text-(length:--ui-font-size-md) flex items-center gap-1.5 py-1 rounded-sm outline-(--ui-color-design-outline-focused-stroke) focus-visible:outline-[length:var(--b24ui-focus-width,2px)]',
    linkLeading: 'rounded-md p-1 inline-flex ring-inset ring',
    linkLeadingIcon: 'size-4 shrink-0',
    linkLabel: 'truncate',
    linkLabelExternalIcon: 'size-3 absolute top-0 text-(--ui-color-design-plain-content-icon-secondary)'
  },
  variants: {
    active: {
      true: {
        link: 'text-(--ui-color-accent-main-primary-alt-2) font-(--ui-font-weight-semi-bold)',
        linkLeading: 'bg-(--ui-color-design-filled-bg) ring-(--ui-color-design-filled-stroke) text-(--ui-color-design-filled-content)'
      },
      false: {
        link: 'text-(--ui-color-design-plain-na-content) hover:text-(--ui-color-design-outline-content) font-(--ui-font-weight-medium) transition-colors',
        linkLeading: 'bg-(--ui-color-design-tinted-na-bg) ring-(--ui-color-design-tinted-na-stroke) text-(--ui-color-design-plain-content-icon-secondary) group-hover:bg-(--ui-color-design-filled-bg) group-hover:ring-(--ui-color-design-filled-stroke) group-hover:text-(--ui-color-design-filled-content) transition'
      }
    }
  }
})
