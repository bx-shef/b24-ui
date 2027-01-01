import { defineTheme } from '../utils/theme'
/**
 * Button
 * A button element that can act as a link or trigger an action.
 * ---
 * @link /api_d7/bitrix/ui/buttons/button.php
 * @see bitrix/js/ui/buttons/src/button/button-color.js
 * @see bitrix/js/ui/buttons/src/button/button-size.js
 *
 * @todo fix src/runtime/air-design-tokens/components/button.css
 * @todo fix hover:air-boost & etc
 */

import { fieldGroupVariant } from './field-group'

const safeList = [
  'invisible'
].join(' ')

export default defineTheme({
  slots: {
    base: [
      'ui-btn',
      'font-[family-name:var(--ui-font-family-primary)]',
      'select-none cursor-pointer inline-flex items-center',
      'relative',
      'outline-transparent focus-visible:outline-[length:var(--b24ui-focus-width,2px)] focus-visible:outline-offset-2',
      'disabled:cursor-not-allowed aria-disabled:cursor-not-allowed disabled:opacity-[var(--b24ui-disabled-opacity,30%)] aria-disabled:opacity-[var(--b24ui-disabled-opacity,30%)]',
      'transition duration-0 ease-linear', // transition-colors
      'border-(length:--ui-btn-border-width)',
      'text-(--ui-btn-color) bg-(--ui-btn-background) border-(--ui-btn-border-color)',
      'hover:text-(--ui-btn-color-hover) hover:bg-(--ui-btn-background-hover) hover:border-(--ui-btn-border-color-hover)',
      'focus:text-(--ui-btn-color-hover) focus:bg-(--ui-btn-background-hover) focus:border-(--ui-btn-border-color-hover)',
      'active:text-(--ui-btn-color-active) active:bg-(--ui-btn-background-active) active:border-(--ui-btn-border-color-active)',
      'disabled:bg-(--ui-btn-background) disabled:border-(--ui-btn-border-color)',
      'aria-disabled:bg-(--ui-btn-background) aria-disabled:border-(--ui-btn-border-color)',
      'focus-visible:outline-(--ui-color-design-outline-focused-stroke)',
      'h-(--ui-btn-height)',
      'text-(length:--ui-btn-font-size) leading-(--ui-btn-height) font-(--ui-btn-font-weight)'
    ].join(' '),
    baseLoading: 'h-full w-full absolute inset-0 flex flex-row flex-nowrap items-center justify-center',
    baseLoadingWaitIcon: 'text-(--ui-btn-color) size-[calc(var(--ui-btn-wait-icon-size)_+_7px)]',
    baseLoadingClockIcon: 'text-(--ui-btn-color) size-[calc(var(--ui-btn-wait-icon-size)_+_7px)]',
    baseLoadingSpinnerIcon: 'text-(--ui-btn-color) size-(--ui-btn-wait-icon-size) animate-spin stroke-2',
    baseLine: [
      'w-full inline-flex items-center justify-center gap-(--ui-btn-icon-space)',
      'ps-(--ui-btn-padding-left) pe-(--ui-btn-padding-right)',
      'h-(--ui-btn-height)'
    ].join(' '),
    label: [
      'h-(--ui-btn-height) max-w-full',
      'inline-flex flex-row items-center',
      'tracking-(--ui-btn-letter-spacing)',
      'overflow-visible',
      'text-clip'
      // 'mt-(--ui-btn-title-compensation)'
    ].join(' '),
    labelInner: [
      'truncate',
      'inline-block',
      'max-w-full',
      'mt-(--ui-btn-title-compensation)'
    ].join(' '),
    leadingIcon: 'text-(--ui-btn-color) shrink-0 size-(--ui-btn-icon-size)',
    leadingAvatar: 'shrink-0 me-[4px]',
    leadingAvatarSize: '',
    trailingIcon: 'text-(--ui-btn-color) shrink-0 size-(--ui-btn-icon-size) mt-(--ui-btn-title-compensation)',
    safeList
  },
  variants: {
    ...fieldGroupVariant,
    color: {
      'air-primary': { base: '--style-filled' },
      'air-primary-success': { base: '--style-filled-success' },
      'air-primary-alert': { base: '--style-filled-alert' },
      'air-primary-copilot': { base: '--style-filled-copilot' },
      'air-secondary': { base: '--style-tinted' },
      'air-secondary-alert': { base: '--style-tinted-alert' },
      'air-secondary-accent': { base: '--style-outline' },
      'air-secondary-accent-1': { base: '--style-outline-accent-1' },
      'air-secondary-accent-2': { base: '--style-outline-accent-2' },
      'air-secondary-no-accent': { base: '--style-outline-no-accent' },
      'air-tertiary': { base: '--style-plain' },
      'air-tertiary-accent': { base: '--style-plain-accent' },
      'air-tertiary-no-accent': { base: '--style-plain-no-accent' },
      'air-selection': { base: '--style-selection' },
      'air-boost': {
        base: [
          '--style-filled-boost',
          'bg-transparent hover:bg-transparent focus:bg-transparent active:bg-transparent disabled:bg-transparent aria-disabled:bg-transparent',
          'from-0% via-58.65% to-100%',
          'bg-radial-[110.42%_110.42%_at_-10.42%_31.25%] from-(--ui-color-design-filled-boost-bg-gradient-1) via-(--ui-color-design-filled-boost-bg-gradient-2) to-(--ui-color-design-filled-boost-bg-gradient-3)',
          'hover:bg-radial-[110.42%_110.42%_at_-10.42%_31.25%] hover:from-(--hover-color-1) via-(--hover-color-2) hover:via-58.65% hover:to-(--hover-color-3)',
          'focus:bg-radial-[110.42%_110.42%_at_-10.42%_31.25%] focus:from-(--hover-color-1) via-(--hover-color-2) focus:via-58.65% to-(--hover-color-3)',
          'active:bg-radial-[110.42%_110.42%_at_-10.42%_31.25%] active:from-(--active-color-1) via-(--active-color-2) active:via-58.65% to-(--active-color-3)',
          'disabled:bg-radial-[110.42%_110.42%_at_-10.42%_31.25%] disabled:from-(--ui-color-design-filled-boost-bg-gradient-1) via-(--ui-color-design-filled-boost-bg-gradient-2) to-(--ui-color-design-filled-boost-bg-gradient-3)',
          'aria-disabled:bg-radial-[110.42%_110.42%_at_-10.42%_31.25%] aria-disabled:from-(--ui-color-design-filled-boost-bg-gradient-1) aria-disabled:via-(--ui-color-design-filled-boost-bg-gradient-2) aria-disabled:to-(--ui-color-design-filled-boost-bg-gradient-3)'
          // 'bg-(--ui-btn-background-gradient)',
          // 'hover:bg-(--ui-btn-background-gradient-hover)',
          // 'focus:bg-(--ui-btn-background-gradient-hover)',
          // 'active:bg-(--ui-btn-background-gradient-active)',
          // 'disabled:bg-(--ui-btn-background-gradient)',
          // 'aria-disabled:bg-(--ui-btn-background-gradient)'
        ].join(' ')
      },
      // @deprecate ////
      'default': { base: '' },
      'danger': { base: '' },
      'success': { base: '' },
      'warning': { base: '' },
      'primary': { base: '' },
      'secondary': { base: '' },
      'collab': { base: '' },
      'ai': { base: '' },
      'link': { base: '' }
    },
    // @deprecate ////
    depth: {
      light: { base: '' },
      normal: { base: '' },
      dark: { base: '' }
    },
    size: {
      xss: {
        base: 'ui-btn-xss',
        leadingAvatarSize: '2xs'
      },
      xs: {
        base: 'ui-btn-xs',
        leadingAvatarSize: '2xs'
      },
      sm: {
        base: 'ui-btn-sm',
        leadingAvatarSize: 'xs'
      },
      md: {
        base: 'ui-btn-md',
        leadingAvatarSize: 'xs'
      },
      lg: {
        base: 'ui-btn-lg',
        leadingAvatarSize: 'md'
      },
      xl: {
        base: 'ui-btn-xl',
        leadingAvatarSize: 'md'
      }
    },
    block: {
      true: {
        base: 'w-full'
      }
    },
    rounded: {
      true: { base: 'rounded-(--ui-border-radius-lg)' },
      false: { base: 'rounded-(--ui-btn-radius)' }
    },
    leading: {
      true: { base: '' }
    },
    trailing: {
      true: { base: '' }
    },
    active: {
      true: {
        base: ''
      },
      false: {
        base: ''
      }
    },
    useLabel: {
      true: { base: '' },
      false: {
        baseLine: 'ps-[4px] pe-[4px]',
        leadingAvatar: 'me-0'
      }
    },
    useDropdown: {
      true: { base: '' }
    },
    useWait: {
      true: { base: '' }
    },
    useClock: {
      true: { base: '' }
    },
    loading: {
      true: { base: '' }
    },
    normalCase: {
      true: { base: 'normal-case' },
      false: { base: 'uppercase' }
    },
    isAir: {
      true: { base: '--air' },
      // old theme
      false: { base: '' }
    }
  },
  compoundVariants: [
    // region default ////
    {
      color: 'default',
      depth: 'light',
      class: { base: '--style-default-light' }
    },
    {
      color: 'default',
      depth: 'normal',
      class: { base: '--style-default' }
    },
    {
      color: 'default',
      depth: 'dark',
      class: { base: '--style-default-dark' }
    },
    // endregion ////
    // region danger ////
    {
      color: 'danger',
      depth: 'light',
      class: { base: '--style-danger-light' }
    },
    {
      color: 'danger',
      depth: 'normal',
      class: { base: '--style-danger' }
    },
    {
      color: 'danger',
      depth: 'dark',
      class: { base: '--style-danger-dark' }
    },
    // endregion ////
    // region success ////
    {
      color: 'success',
      depth: 'light',
      class: { base: '--style-success-light' }
    },
    {
      color: 'success',
      depth: 'normal',
      class: { base: '--style-success' }
    },
    {
      color: 'success',
      depth: 'dark',
      class: { base: '--style-success-dark' }
    },
    // endregion ////
    // region warning ////
    {
      color: 'warning',
      depth: 'light',
      class: { base: '--style-warning-light' }
    },
    {
      color: 'warning',
      depth: 'normal',
      class: { base: '--style-warning' }
    },
    {
      color: 'warning',
      depth: 'dark',
      class: { base: '--style-warning-dark' }
    },
    // endregion ////
    // region primary ////
    {
      color: 'primary',
      depth: 'light',
      class: { base: '--style-primary-light' }
    },
    {
      color: 'primary',
      depth: 'normal',
      class: { base: '--style-primary' }
    },
    {
      color: 'primary',
      depth: 'dark',
      class: { base: '--style-primary-dark' }
    },
    // endregion ////
    // region secondary ////
    {
      color: 'secondary',
      depth: 'light',
      class: { base: '--style-secondary-light' }
    },
    {
      color: 'secondary',
      depth: 'normal',
      class: { base: '--style-secondary' }
    },
    {
      color: 'secondary',
      depth: 'dark',
      class: { base: '--style-secondary-dark' }
    },
    // endregion ////
    // region collab ////
    {
      color: 'collab',
      depth: 'light',
      class: { base: '--style-collab-light' }
    },
    {
      color: 'collab',
      depth: 'normal',
      class: { base: '--style-collab' }
    },
    {
      color: 'collab',
      depth: 'dark',
      class: { base: '--style-collab-dark' }
    },
    // endregion ////
    // region ai ////
    {
      color: 'ai',
      depth: 'light',
      class: { base: '--style-ai-light' }
    },
    {
      color: 'ai',
      depth: 'normal',
      class: { base: '--style-ai' }
    },
    {
      color: 'ai',
      depth: 'dark',
      class: { base: '--style-ai-dark' }
    },
    // endregion ////
    // region link ////
    {
      color: 'link',
      depth: 'light',
      class: { base: '--style-link-light' }
    },
    {
      color: 'link',
      depth: 'normal',
      class: { base: '--style-link' }
    },
    {
      color: 'link',
      depth: 'dark',
      class: { base: '--style-link-dark' }
    },
    // endregion ////
    // Each icon compensates only its own edge.
    {
      leading: true,
      useLabel: true,
      class: {
        baseLine: 'ps-[calc(var(--ui-btn-padding-left)_-_var(--ui-btn-icon-compensation))]'
      }
    },
    {
      trailing: true,
      useLabel: true,
      class: {
        baseLine: 'pe-[calc(var(--ui-btn-padding-right)_-_var(--ui-btn-icon-compensation))]'
      }
    },
    // region single icon ////
    {
      leading: true,
      trailing: false,
      useLabel: false,
      class: { base: 'w-(--ui-btn-height)' }
    },
    {
      leading: false,
      trailing: true,
      useDropdown: false,
      useLabel: false,
      class: { base: 'w-(--ui-btn-height)' }
    }
    // endregion ////
  ],
  defaultVariants: {
    size: 'md',
    color: 'air-secondary-no-accent',
    depth: 'normal',
    normalCase: true,
    isAir: true
  }
})
