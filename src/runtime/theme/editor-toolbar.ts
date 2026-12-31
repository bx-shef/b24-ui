import { defineTheme } from '../utils/theme'
/**
 * EditorToolbar
 * A customizable toolbar for editor actions with multiple display modes: fixed, bubble, or floating.
 * ---
 */

export default defineTheme({
  slots: {
    root: 'focus:outline-none',
    base: 'flex items-stretch gap-1.5',
    group: 'flex items-center gap-0.5',
    separator: 'w-px self-stretch bg-(--ui-color-design-tinted-na-stroke)'
  },
  variants: {
    layout: {
      /**
       * A menu over the text never gets wider than the screen (#297): groups, and buttons in a
       * long group, wrap to the next row instead of stretching the page on a phone. The 1rem
       * matches the 8px `shift` padding of the menu in EditorToolbar.vue.
       */
      bubble: {
        base: 'backdrop-blur-3xl bg-[color:var(--b24ui-bg-overlay,var(--ui-color-bg-content-primary))] border border-(--ui-color-divider-default) rounded-md p-1 flex-wrap max-w-[calc(100vw-1rem)]',
        group: 'flex-wrap'
      },
      floating: {
        base: 'backdrop-blur-3xl bg-[color:var(--b24ui-bg-overlay,var(--ui-color-bg-content-primary))] border border-(--ui-color-divider-default) rounded-md p-1 flex-wrap max-w-[calc(100vw-1rem)]',
        group: 'flex-wrap'
      },
      fixed: {
        base: ''
      }
    }
  }
})
