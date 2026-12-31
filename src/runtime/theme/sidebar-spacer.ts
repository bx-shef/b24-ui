import { defineTheme } from '../utils/theme'
/**
 * SidebarSpacer
 * ---
 * @deprecated This component is deprecated and will be removed in version `3.0.0`
 */

export default defineTheme({
  slots: {
    root: [
      'mt-8',
      'flex-1'
    ].join(' ')
  }
})
