import { defineTheme } from '../utils/theme'
/**
 * DashboardToolbar
 * A secondary action bar positioned beneath the main navigation in dashboards.
 * ---
 */
export default defineTheme({
  slots: {
    root: 'shrink-0 flex items-center justify-between border-0 px-[var(--b24ui-gutter,calc(var(--spacing)*4))] gap-1.5 overflow-x-auto min-h-[49px]',
    left: 'flex items-center gap-1.5',
    right: 'flex items-center gap-1.5'
  }
})
