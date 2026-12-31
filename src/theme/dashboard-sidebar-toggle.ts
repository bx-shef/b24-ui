/**
 * DashboardSidebarToggle
 * A mobile menu button that shows or hides the sidebar navigation.
 * ---
 */
export default {
  slots: { base: 'lg:hidden' },
  variants: {
    side: {
      left: { base: '' },
      right: { base: '' }
    }
  }
}
