import { defineTheme } from '../../utils/theme'
/**
 * ProseCodeTree
 * A file tree next to the content of the selected file.
 * ---
 * Ported from nuxt/ui v4 `src/runtime/theme/prose/code-tree.ts`: same slots and the
 * same `active` variant, the same layout (three columns from `lg`, 450px
 * high) and paddings. Colors are air tokens instead of the neutral palette:
 * borders — `--ui-color-design-tinted-na-stroke` (as `ProseCodeGroup`), nesting
 * line — `--ui-color-divider-default`, selected file — the selection token,
 * hover — the hover token (as `Tree`), focus ring — the design system's focus
 * token instead of `primary/25`. Text is `--ui-font-size-md` (14px), upstream's
 * `text-sm`.
 */
export default defineTheme({
  slots: {
    root: 'relative lg:h-[450px] my-5 grid lg:grid-cols-3 border border-(--ui-color-design-tinted-na-stroke) rounded-(--ui-border-radius-md)',
    list: 'isolate relative p-2 border-b lg:border-b-0 lg:border-e border-(--ui-color-design-tinted-na-stroke) overflow-y-auto',
    item: '',
    listWithChildren: 'ms-4.5 border-s border-(--ui-color-divider-default)',
    itemWithChildren: 'ps-1.5 -ms-px',
    link: [
      'relative group peer w-full px-2.5 py-1.5 flex items-center gap-1.5',
      'text-(length:--ui-font-size-md)',
      'before:absolute before:inset-y-px before:inset-x-0 before:z-[-1] before:rounded-(--ui-border-radius-sm)',
      'focus:outline-none focus-visible:outline-none',
      'before:outline-(--ui-color-design-outline-focused-stroke) focus-visible:before:outline-[length:var(--b24ui-focus-width,3px)]'
    ].join(' '),
    linkLeadingIcon: 'size-4 shrink-0',
    linkLabel: 'truncate',
    linkTrailing: 'ms-auto inline-flex gap-1.5 items-center',
    linkTrailingIcon: 'size-5 transform transition-transform duration-200 ease-out motion-reduce:transition-none shrink-0 group-data-expanded:rotate-180 text-(--ui-color-design-plain-content-icon-secondary)',
    content: 'overflow-hidden lg:col-span-2 flex flex-col [&>div]:my-0 [&>div]:flex-1 [&>div]:flex [&>div]:flex-col [&>div>div]:border-0 [&>div>pre]:border-b-0 [&>div>pre]:border-s-0 [&>div>pre]:border-e-0 [&>div>pre]:rounded-s-none [&>div>pre]:flex-1 [&>div]:overflow-y-auto'
  },
  variants: {
    active: {
      true: {
        link: 'text-legend before:bg-(--ui-color-design-selection-bg)'
      },
      false: {
        link: 'text-label hover:text-legend hover:before:bg-(--ui-color-base-black-fixed)/3 dark:hover:before:bg-(--ui-color-base-black-fixed) transition-colors before:transition-colors'
      }
    }
  }
})
