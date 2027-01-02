import { defineTheme } from '../utils/theme'
/**
 * Header
 * A header that adapts its structure and content to different screen sizes.
 * ---
 */
export default defineTheme({
  slots: {
    start: '',
    end: '',
    root: 'bg-(--ui-color-bg-content-primary)/75 backdrop-blur-sm border-b border-(--ui-color-divider-default) h-(--b24ui-header-height) sticky top-0 z-50',
    container: 'flex items-center justify-between gap-3 h-full',
    left: 'lg:flex-1 flex items-center gap-1.5',
    center: 'hidden lg:flex',
    right: 'flex items-center justify-end lg:flex-1 gap-1.5',
    title: 'b24ui-heading shrink-0 font-[number:var(--b24ui-font-weight-heading,var(--font-weight-bold))] text-xl text-label flex items-end gap-1.5',
    toggle: 'lg:hidden pointer-coarse:min-h-11 pointer-coarse:min-w-11',
    content: 'lg:hidden',
    overlay: 'lg:hidden',
    header: 'px-[var(--b24ui-gutter,calc(var(--spacing)*4))] sm:px-[var(--b24ui-gutter,calc(var(--spacing)*6))] h-(--b24ui-header-height) shrink-0 flex items-center justify-between gap-3',
    body: 'p-[var(--b24ui-gutter,calc(var(--spacing)*4))] sm:p-[var(--b24ui-gutter,calc(var(--spacing)*6))] overflow-y-auto'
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
