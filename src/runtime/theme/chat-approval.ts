import { defineTheme } from '../utils/theme'

export default defineTheme({
  slots: {
    root: 'grid min-w-0 gap-3 rounded-xl border border-default bg-default p-4 text-sm text-label wrap-anywhere',
    header: 'flex flex-wrap justify-between gap-2 text-description tabular-nums',
    list: 'grid min-w-0 gap-3 divide-y divide-default',
    item: 'grid min-w-0 gap-2 not-first:pt-3',
    title: 'font-semibold text-base',
    fields: 'grid gap-1.5 min-w-0',
    field: 'grid gap-1 min-w-0 rounded-md bg-elevated px-3 py-2',
    value: 'whitespace-pre-wrap wrap-anywhere select-text',
    hint: 'text-description',
    actions: 'flex flex-wrap gap-2',
    button: 'min-h-11'
  }
})
