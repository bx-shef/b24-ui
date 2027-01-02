import { defineTheme } from '../utils/theme'
/**
 * Tabs
 * A set of tab panels that are displayed one at a time.
 * Like this:
 * - crm.entity.detail -> tabs
 * - slider -> left items
 * - slider.Settings -> in content
 * ---
 * @see .main-buttons__scope.--air at bitrix/components/bitrix/main.interface.buttons/templates/.default/style.css
 */

/**
 * @todo font
 * @todo variant crm.detail
 * @todo variant slider.lef.menu
 * @todo variant settings.content
 * @todo scroll / flex-wrap long list tabs
 */

// In browsers without anchor positioning, keep the original trigger fallback.
// Active-tab highlight shown before reka-ui's `TabsIndicator` mounts (SSR / pre-hydration).
// reka-ui only renders the real indicator on the client (it needs DOM measurements), so we gate
// a CSS-only pseudo-element fallback on the active trigger by the *absence* of the indicator
// element — the instant reka's measured indicator appears, this selector stops matching.

export default defineTheme({
  slots: {
    root: [
      'style-outline-accent-2', // air-secondary-accent-2
      'flex items-center gap-2'
    ].join(' '),
    list: 'relative flex p-1 group',
    indicator: 'absolute transition-[translate,width] duration-200 motion-reduce:transition-none',
    trigger: [
      'group relative inline-flex items-center min-w-0',
      'data-[state=inactive]:text-(--ui-color-design-plain-na-content)',
      'hover:data-[state=inactive]:not-disabled:text-(--ui-color-design-selection-content)',
      'font-(--ui-font-weight-medium)',
      'cursor-pointer',
      'disabled:cursor-not-allowed',
      'disabled:opacity-[var(--b24ui-disabled-opacity,30%)]',
      'transition-colors',
      'rounded-(--ui-border-radius-md)' // @memo for ring
    ].join(' '),
    leadingIcon: 'shrink-0',
    leadingAvatar: 'shrink-0',
    leadingAvatarSize: '',
    label: '',
    trailingBadge: 'shrink-0',
    trailingBadgeSize: 'sm',
    content: 'focus:outline-none w-full'
  },
  variants: {
    variant: {
      link: {
        list: 'border-(--ui-color-divider-vibrant-accent-more)',
        indicator: 'rounded-(--ui-border-radius-pill)',
        trigger: ['focus:outline-none', `not-supports-[((anchor-scope:--b24-tab)_and_(width:anchor-size(width)))]:in-[[data-slot=list]:not(:has([data-slot=indicator]))]:data-[state=active]:after:content-[''] not-supports-[((anchor-scope:--b24-tab)_and_(width:anchor-size(width)))]:in-[[data-slot=list]:not(:has([data-slot=indicator]))]:data-[state=active]:after:absolute not-supports-[((anchor-scope:--b24-tab)_and_(width:anchor-size(width)))]:in-[[data-slot=list]:not(:has([data-slot=indicator]))]:data-[state=active]:after:rounded-(--ui-border-radius-pill)`]
      }
    },
    orientation: {
      horizontal: {
        root: 'flex-col',
        list: 'w-full',
        indicator: 'left-[var(--b24-tab-start,0px)] w-(--reka-tabs-indicator-size) translate-x-(--reka-tabs-indicator-position)',
        trigger: 'justify-center'
      },
      vertical: {
        list: 'flex-col',
        indicator: 'top-[var(--b24-tab-start,0px)] h-(--reka-tabs-indicator-size) translate-y-(--reka-tabs-indicator-position)'
      }
    },
    size: {
      xss: {
        trigger: 'px-2 py-1 text-(length:--ui-font-size-4xs)/[1rem] gap-1',
        leadingIcon: 'size-[var(--ui-control-icon-size-xss,--spacing(3.5))]',
        trailingBadgeSize: 'xs',
        leadingAvatarSize: '3xs'
      },
      xs: {
        trigger: 'px-2 py-1 text-(length:--ui-font-size-xs)/[1rem] gap-1',
        leadingIcon: 'size-[var(--ui-control-icon-size-xs,--spacing(3.5))]',
        trailingBadgeSize: 'xs',
        leadingAvatarSize: '3xs'
      },
      sm: {
        trigger: 'px-2.5 py-1.5 text-(length:--ui-font-size-sm)/[1rem] gap-1.5',
        leadingIcon: 'size-[var(--ui-control-icon-size-sm,--spacing(3.5))]',
        trailingBadgeSize: 'xs',
        leadingAvatarSize: '3xs'
      },
      md: {
        trigger: 'px-3 py-1.5 text-(length:--ui-font-size-md)/[normal] gap-1.5',
        leadingIcon: 'size-5',
        leadingAvatarSize: '2xs'
      },
      lg: {
        trigger: 'px-3 py-2 text-(length:--ui-font-size-lg)/[normal] gap-2',
        leadingIcon: 'size-5',
        leadingAvatarSize: '2xs'
      },
      xl: {
        trigger: 'px-3 py-2 text-(length:--ui-font-size-xl)/[normal] gap-2',
        leadingIcon: 'size-6',
        leadingAvatarSize: 'xs'
      }
    }
  },
  compoundVariants: [
    // region orientation ////
    // region orientation horizontal.link ////
    {
      orientation: 'horizontal',
      variant: 'link',
      class: {
        list: 'border-b -mb-px',
        indicator: '-bottom-px h-px',
        trigger: 'not-supports-[((anchor-scope:--b24-tab)_and_(width:anchor-size(width)))]:in-[[data-slot=list]:not(:has([data-slot=indicator]))]:data-[state=active]:after:inset-x-0 not-supports-[((anchor-scope:--b24-tab)_and_(width:anchor-size(width)))]:in-[[data-slot=list]:not(:has([data-slot=indicator]))]:data-[state=active]:after:-bottom-[calc(var(--spacing)+1px)] not-supports-[((anchor-scope:--b24-tab)_and_(width:anchor-size(width)))]:in-[[data-slot=list]:not(:has([data-slot=indicator]))]:data-[state=active]:after:h-px'
      }
    },
    // endregion ////
    // region orientation vertical.link ////
    {
      orientation: 'vertical',
      variant: 'link',
      class: {
        list: 'border-s -ms-px',
        indicator: '-start-px w-px',
        trigger: 'not-supports-[((anchor-scope:--b24-tab)_and_(width:anchor-size(width)))]:in-[[data-slot=list]:not(:has([data-slot=indicator]))]:data-[state=active]:after:inset-y-0 not-supports-[((anchor-scope:--b24-tab)_and_(width:anchor-size(width)))]:in-[[data-slot=list]:not(:has([data-slot=indicator]))]:data-[state=active]:after:-start-[calc(var(--spacing)+1px)] not-supports-[((anchor-scope:--b24-tab)_and_(width:anchor-size(width)))]:in-[[data-slot=list]:not(:has([data-slot=indicator]))]:data-[state=active]:after:w-px'
      }
    },
    // endregion ////
    // endregion ////
    // region color ////
    {
      variant: 'link',
      class: {
        indicator: 'bg-(--ui-color-design-selection-content)',
        trigger: [
          'focus-visible:ring-[length:var(--b24ui-focus-width,1px)] focus-visible:ring-inset',
          'data-[state=active]:text-(--b24ui-color)',
          'focus-visible:ring-(--ui-color-design-selection-content)',
          'not-supports-[((anchor-scope:--b24-tab)_and_(width:anchor-size(width)))]:in-[[data-slot=list]:not(:has([data-slot=indicator]))]:data-[state=active]:after:bg-(--ui-color-design-selection-content)'
        ]
      }
    }
    // endregion ////
  ],
  defaultVariants: {
    variant: 'link',
    size: 'md'
  }
})
