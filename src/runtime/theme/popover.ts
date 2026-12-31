import { defineTheme } from '../utils/theme'
/**
 * Popover
 * A non-modal popup window for showing messages or gathering user input.
 * ---
 * @see src/runtime/theme/dropdown-menu.ts
 */
export default defineTheme({
  slots: {
    content: [
      'base-mode',
      'bg-[color:var(--b24ui-bg-overlay,var(--ui-color-bg-content-primary))]',
      'shadow-(--popup-window-box-shadow)',
      'rounded-(--ui-border-radius-xl) will-change-[opacity]',
      // 'ring ring-(--ui-color-divider-default)',
      'motion-safe:data-[state=open]:animate-[scale-in_100ms_var(--ease-out)] motion-safe:data-[state=closed]:animate-[scale-out_100ms_var(--ease-out)]',
      'origin-(--reka-popover-content-transform-origin)',
      'focus:outline-none pointer-events-auto'
    ].join(' '),
    arrow: 'fill-[color:var(--b24ui-bg-overlay,var(--ui-color-bg-content-primary))]' // stroke-(--ui-color-divider-default)
  }
})
