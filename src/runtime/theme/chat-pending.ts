import { defineTheme } from '../utils/theme'

export default defineTheme({
  slots: {
    root: 'flex items-center gap-2 min-w-0 text-sm text-label',
    leading: 'shrink-0 empty:hidden',
    label: 'min-w-0 truncate',
    duration: 'shrink-0 tabular-nums text-description',
    stop: 'shrink-0 ms-auto min-w-11 min-h-11'
  }
})
