import { defineTheme } from '../utils/theme'
/**
 * Page
 * A page grid divided into three columns: left sidebar, main content area, and right sidebar.
 * ---
 */
export default defineTheme({
  slots: {
    start: '',
    end: '',
    root: 'flex flex-col lg:grid lg:grid-cols-10 lg:gap-10',
    left: 'lg:col-span-2',
    center: 'lg:col-span-8',
    right: 'lg:col-span-2 order-first lg:order-last'
  },
  variants: {
    left: {
      true: { base: '' }
    },
    right: {
      true: { base: '' }
    }
  },
  compoundVariants: [
    {
      left: true,
      right: true,
      class: {
        center: 'lg:col-span-6'
      }
    },
    {
      left: false,
      right: false,
      class: {
        center: 'lg:col-span-10'
      }
    }
  ]
})
