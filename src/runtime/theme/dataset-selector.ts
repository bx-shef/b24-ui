import { defineTheme } from '../utils/theme'

export default defineTheme({
  slots: {
    root: 'flex min-w-0 flex-col gap-3 wrap-anywhere',
    select: 'w-full min-w-0',
    preview: 'space-y-2',
    issues: 'list-inside list-disc wrap-anywhere',
    actions: 'flex flex-wrap gap-2',
    loading: '',
    error: '',
    empty: '',
    summary: '',
    conflict: '',
    issue: ''
  }
})
