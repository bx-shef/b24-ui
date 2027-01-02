import { defineTheme } from '../utils/theme'
/**
 * DashboardNavbar
 * A responsive navigation bar for dashboards.
 * ---
 */
export default defineTheme({
  slots: {
    start: '',
    end: '',
    root: 'h-(--b24ui-header-height) shrink-0 flex items-center justify-between ps-[var(--b24ui-gutter,calc(var(--spacing)*2))] pe-[var(--b24ui-gutter,calc(var(--spacing)*4))] lg:ps-[var(--b24ui-gutter,calc(var(--spacing)*4))] lg:pe-[var(--b24ui-gutter,calc(var(--spacing)*4))] gap-1.5',
    left: 'flex items-center gap-1.5 min-w-0',
    icon: 'shrink-0 size-5 self-center me-1.5',
    title: 'b24ui-heading flex items-center gap-1.5 text-[length:25px] bitrix-mobile:text-[length:18px] font-[number:var(--b24ui-font-weight-heading,var(--font-weight-medium))] text-(--ui-color-base-1) truncate',
    center: 'hidden lg:flex',
    right: 'flex items-center shrink-0 gap-3',
    toggle: ''
  },
  variants: {
    toggleSide: {
      left: {
        toggle: '-ms-[var(--ui-control-py-md,--spacing(1.5))]'
      },
      right: {
        toggle: '-me-[var(--ui-control-py-md,--spacing(1.5))]'
      }
    }
  }
})
