import { defineTheme } from '../utils/theme'
/**
 * DashboardSidebarCollapse
 * A desktop toggle button that collapses the sidebar to provide more space for content.
 * ---
 */
export default defineTheme({
  slots: { base: 'hidden lg:flex' },
  variants: {
    side: {
      left: { base: '' },
      right: { base: '' }
    }
  }
})
