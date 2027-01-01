import { defineTheme } from '../utils/theme'
/**
 * Splitter
 * Resizable panel group
 * ---
 * @link https://reka-ui.com/docs/components/splitter
 */

export default defineTheme({
  slots: {
    root: '',
    panel: 'flex',
    handle: [
      'group relative shrink-0',
      'outline-transparent focus-visible:outline-[length:var(--b24ui-focus-width,2px)] focus-visible:outline-offset-2 focus-visible:outline-(--ui-color-design-outline-focused-stroke)',
      'data-[panel-resize-handle-enabled=false]:cursor-default'
    ].join(' ')
  },
  variants: {
    orientation: {
      horizontal: {
        handle: 'w-2 cursor-col-resize'
      },
      vertical: {
        handle: 'h-2 cursor-row-resize'
      }
    }
  }
})
