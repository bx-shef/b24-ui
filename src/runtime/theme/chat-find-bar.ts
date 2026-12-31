import { defineTheme } from '../utils/theme'

export default defineTheme({
  slots: {
    root: 'flex flex-wrap items-center gap-1 min-w-0 rounded-xl border border-default bg-default p-2 text-sm text-label',
    field: 'w-full min-w-0 sm:w-auto sm:flex-1',
    count: 'me-auto min-w-10 px-1 text-center tabular-nums text-description',
    button: 'min-h-11 min-w-11',
    preview: 'w-full truncate px-2 text-description'
  }
})
