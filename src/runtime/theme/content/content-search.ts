import { defineTheme } from '../../utils/theme'
/**
 * ContentSearch
 * A ready-to-use Command Palette component for your documentation.
 * ---
 */

export default defineTheme({
  slots: {
    modal: 'p-0 pt-0 pb-[10px]',
    input: '',
    filter: ''
  },
  variants: {
    fullscreen: {
      false: {
        modal: 'sm:max-w-[768px] h-full sm:h-[436px]'
      }
    },
    size: {
      xss: {},
      xs: {},
      sm: {},
      md: {},
      lg: {},
      xl: {}
    }
  },
  defaultVariants: {
    size: 'md'
  }
})
