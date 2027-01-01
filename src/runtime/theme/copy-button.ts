import { defineTheme } from '../utils/theme'

export default defineTheme({
  slots: {
    root: 'inline-flex max-w-full min-w-0 flex-wrap items-center gap-2',
    button: 'min-w-11 min-h-11 max-w-full aria-disabled:opacity-[var(--b24ui-disabled-opacity,50%)] aria-disabled:cursor-not-allowed',
    status: 'text-sm text-label wrap-anywhere'
  }
})
