import { defineTheme } from '../utils/theme'
/**
 * PageSection
 * A responsive section.
 * ---
 */
export default defineTheme({
  slots: {
    root: 'relative isolate',
    container: 'flex flex-col lg:grid py-6 sm:py-8 lg:py-10 gap-8 sm:gap-16',
    wrapper: '',
    header: '',
    leading: 'flex items-center mb-6',
    leadingIcon: 'size-10 shrink-0 text-(--ui-color-accent-main-primary)',
    headline: 'mb-3',
    title: 'b24ui-heading text-(length:--ui-font-size-3xl) sm:text-(length:--ui-font-size-4xl) lg:text-(length:--ui-font-size-5xl) text-pretty wrap-anywhere tracking-tight font-[number:var(--b24ui-font-weight-heading,var(--ui-font-weight-bold))] text-label',
    description: 'text-(length:--ui-font-size-md) sm:text-(length:--ui-font-size-lg) text-description',
    body: 'mt-8',
    features: 'grid',
    footer: 'mt-8',
    links: 'flex flex-wrap gap-x-6 gap-y-3'
  },
  variants: {
    orientation: {
      horizontal: {
        container: 'lg:grid-cols-2 lg:items-center',
        description: 'text-pretty',
        features: 'gap-4'
      },
      vertical: {
        container: '',
        headline: 'justify-center',
        leading: 'justify-center',
        title: 'text-center',
        description: 'text-center text-balance',
        links: 'justify-center',
        features: 'sm:grid-cols-2 lg:grid-cols-3 gap-8'
      }
    },
    reverse: {
      true: {
        wrapper: 'order-last'
      }
    },
    headline: {
      true: {
        headline: 'font-(--ui-font-weight-semi-bold) text-(--ui-color-accent-main-primary) flex items-center gap-1.5'
      }
    },
    title: {
      true: {
        description: 'mt-3'
      }
    },
    description: {
      true: { base: '' }
    },
    body: {
      true: { base: '' }
    }
  },
  compoundVariants: [{
    orientation: 'vertical',
    title: true,
    class: {
      body: 'mt-16'
    }
  }, {
    orientation: 'vertical',
    description: true,
    class: {
      body: 'mt-16'
    }
  }, {
    orientation: 'vertical',
    body: true,
    class: {
      footer: 'mt-16'
    }
  }]
})
