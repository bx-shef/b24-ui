import { defineTheme } from '../utils/theme'
/**
 * DashboardPanel
 * A resizable panel component for dashboards.
 * ---
 */
export default defineTheme({
  slots: {
    root: 'relative flex flex-col min-w-0 min-h-svh shrink-0',
    body: 'flex flex-col gap-4 flex-1 overflow-y-auto sm:p-[var(--b24ui-gutter,calc(var(--spacing)*4))] sm:pt-0 scrollbar-thin',
    handle: ''
  },
  variants: {
    size: {
      true: {
        root: 'w-full lg:w-(--width)'
      },
      false: {
        root: 'flex-1'
      }
    }
  }
})
