import { defineTheme } from '../utils/theme'
/**
 * AvatarGroup
 * Stack multiple avatars in a group.
 * ---
 */
export default defineTheme({
  slots: {
    root: 'inline-flex justify-end',
    base: 'relative rounded-full last:me-0'
  },
  variants: {
    size: {
      '3xs': { base: '-me-0.5' },
      '2xs': { base: '-me-0.5' },
      'xs': { base: '-me-0.5' },
      'sm': { base: '-me-1.5' },
      'md': { base: '-me-1.5' },
      'lg': { base: '-me-1.5' },
      'xl': { base: '-me-2' },
      '2xl': { base: '-me-2' },
      '3xl': { base: '-me-2' }
    },
    color: {
      'air-primary': { base: '' },
      'air-primary-success': { base: '' },
      'air-primary-alert': { base: '' },
      'air-primary-copilot': { base: '' },
      'air-primary-warning': { base: '' },
      'air-primary-no-accent': { base: '' },
      'air-secondary': { base: '' },
      'air-secondary-alert': { base: '' },
      'air-secondary-accent': { base: '' },
      'air-secondary-accent-1': { base: '' },
      'air-secondary-accent-2': { base: '' },
      'air-secondary-no-accent': { base: '' },
      'air-tertiary': { base: '' },
      'air-tertiary-accent': { base: '' },
      'air-tertiary-no-accent': { base: '' },
      'air-selection': { base: '' },
      'air-boost': { base: '' }
    }
  },
  defaultVariants: {
    size: 'md',
    color: 'air-secondary-no-accent'
  }
})
