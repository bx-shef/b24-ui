import { defineTheme } from '../utils/theme'
/**
 * DashboardSidebarToggle
 * A mobile menu button that shows or hides the sidebar navigation.
 * ---
 */
export default defineTheme({
  slots: { base: 'lg:hidden' },
  variants: {
    side: {
      left: { base: '' },
      right: { base: '' }
    }
  }
})
