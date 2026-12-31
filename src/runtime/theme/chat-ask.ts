import { defineTheme } from '../utils/theme'

export default defineTheme({
  slots: {
    root: 'grid min-w-0 gap-4 rounded-xl border border-default bg-default p-4 text-sm text-label wrap-anywhere',
    question: 'grid min-w-0 gap-2',
    title: 'font-semibold text-base',
    item: 'min-h-11 min-w-0 wrap-anywhere',
    hint: 'text-description text-sm',
    actions: 'flex flex-wrap gap-2',
    button: 'min-h-11'
  }
})
