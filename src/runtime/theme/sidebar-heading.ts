import { defineTheme } from '../utils/theme'
/**
 * SidebarHeading
 * ---
 * @deprecated This component is deprecated and will be removed in version `3.0.0`
 */

export default defineTheme({
  slots: {
    root: [
      'mb-1',
      'text-(length:--ui-font-size-xs)/[normal]', // text-xs/6
      'font-(--ui-font-weight-medium)',
      'text-legend'
    ].join(' ')
  }
})
