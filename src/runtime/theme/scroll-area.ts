import { defineTheme } from '../utils/theme'
/**
 * ScrollArea
 * A flexible scrollable viewport component that implements virtualization to handle large datasets with optimal performance.
 * ---
 */

export default defineTheme({
  slots: {
    root: 'relative',
    viewport: 'relative flex',
    item: ''
  },
  variants: {
    orientation: {
      vertical: {
        root: 'overflow-y-auto overflow-x-hidden',
        viewport: 'flex-col',
        item: ''
      },
      horizontal: {
        root: 'overflow-x-auto overflow-y-hidden',
        viewport: 'flex-row',
        item: ''
      }
    },
    shadow: {
      true: {
        root: 'data-[orientation=vertical]:scroll-shadow-y data-[orientation=horizontal]:scroll-shadow-x'
      }
    },
    externalScroll: {
      true: {
        root: 'overflow-visible'
      }
    }
  }
})
