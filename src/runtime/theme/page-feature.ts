import { defineTheme } from '../utils/theme'
/**
 * PageFeature
 *  A feature showcase component to present your app's main functionalities.
 * ---
 */
export default defineTheme({
  slots: {
    root: 'relative rounded-sm',
    wrapper: '',
    leading: 'inline-flex items-center justify-center',
    leadingIcon: 'size-5 shrink-0 text-(--ui-color-accent-main-primary)',
    title: 'b24ui-heading text-(length:--ui-font-size-lg) text-pretty wrap-anywhere font-[number:var(--b24ui-font-weight-heading,var(--ui-font-weight-semi-bold))] text-label',
    description: 'text-(length:--ui-font-size-md) text-pretty wrap-anywhere text-description'
  },
  variants: {
    orientation: {
      horizontal: {
        root: 'flex items-start gap-2.5',
        leading: 'p-0.5'
      },
      vertical: {
        leading: 'mb-2.5'
      }
    },
    to: {
      true: {
        root: 'has-focus-visible:ring-[length:var(--b24ui-focus-width,2px)] has-focus-visible:ring-(--ui-color-accent-soft-element-blue) transition'
      }
    },
    title: {
      true: {
        description: 'mt-1'
      }
    }
  }
})
