import { defineTheme } from '../utils/theme'

export default defineTheme({
  slots: {
    root: 'grid min-w-0 gap-2 text-sm text-label',
    header: 'flex items-start gap-2 min-w-0',
    leading: 'shrink-0 flex items-center min-h-11 empty:hidden',
    progress: 'min-w-0 flex-1',
    trigger: 'min-h-11 text-start',
    label: 'min-w-0 whitespace-normal wrap-anywhere',
    steps: 'grid gap-2 min-w-0 py-1',
    step: 'min-w-0 wrap-anywhere',
    stop: 'shrink-0 min-w-11 min-h-11',
    answer: 'min-w-0 wrap-anywhere text-base text-label'
  }
})
