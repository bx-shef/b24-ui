import { defineTheme } from '../utils/theme'

export default defineTheme({
  slots: {
    root: 'min-w-0 max-w-full rounded-xl border border-default bg-default',
    header: 'flex flex-wrap items-center gap-2 border-b border-default py-2 px-3',
    filename: 'min-w-0 font-mono text-sm text-label wrap-anywhere',
    copy: 'ms-auto',
    body: 'min-w-0 overflow-x-auto',
    pre: 'm-0 p-4 whitespace-pre-wrap wrap-anywhere text-sm text-label',
    code: 'font-mono'
  }
})
