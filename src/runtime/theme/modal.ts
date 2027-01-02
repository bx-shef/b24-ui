import { defineTheme } from '../utils/theme'
/**
 * Modal
 * A dialog window that can be used to display a message or request user input.
 * ---
 * @link: /api_d7/bitrix/ui/dialogs/dialogs.php
 * @see bitrix/js/ui/dialogs/messagebox/..
 *
 * @todo use modal template from - What's new in Bitrix24 + set position ~> top-right
 * @todo add wizard component
 */

export default defineTheme({
  slots: {
    overlay: 'fixed inset-0',
    content: [
      'base-mode',
      'bg-[color:var(--b24ui-bg-overlay,var(--ui-color-bg-content-primary))]',
      'flex flex-col gap-0',
      'focus:outline-none'
    ].join(' '),
    contentWrapper: 'flex-1 flex flex-col gap-0',
    header: 'data-close-only:min-h-0 data-close-only:pb-0 data-close-only:border-b-0 px-[var(--b24ui-gutter,calc(var(--spacing)*4))] py-4 sm:px-[var(--b24ui-gutter,calc(var(--spacing)*6))] flex items-stretch justify-between gap-1.5 min-h-(--b24ui-header-height)',
    wrapper: 'min-h-full min-w-0 wrap-anywhere flex-1 flex flex-col items-start justify-center gap-0',
    body: [
      'px-[var(--b24ui-gutter,calc(var(--spacing)*4))] sm:px-[var(--b24ui-gutter,calc(var(--spacing)*6))] flex-1',
      'text-(--ui-color-base-2)',
      'text-(length:--ui-font-size-md) leading-normal'
    ].join(' '),
    footer: [
      'px-[var(--b24ui-gutter,calc(var(--spacing)*4))] py-4 sm:px-[var(--b24ui-gutter,calc(var(--spacing)*6))] sm:py-6',
      'flex flex-wrap items-center justify-end gap-3'
      // 'border-t border-t-1 border-t-(--ui-color-divider-default)'
    ].join(' '),
    title: [
      'font-[family-name:var(--b24ui-font-heading,var(--ui-font-family-primary))]',
      'text-(--ui-color-base-1)',
      'font-[number:var(--b24ui-font-weight-heading,var(--ui-font-weight-bold))]',
      'mb-0',
      'text-[calc(var(--ui-font-size-2xl)+1px)]/(--ui-font-size-2xl)',
      'wrap-break-word'
    ].join(' '),
    description: [
      'text-description',
      'text-(length:--ui-font-size-sm)',
      'wrap-break-word'
    ].join(' '),
    confirm: [
      '[--ui-btn-color:var(--ui-color-base-white-fixed)]',
      'text-(--ui-color-base-white-fixed)!',
      'bg-[color-mix(in_srgb,var(--ui-color-accent-main-primary)_78%,black)]!',
      'hover:bg-[color-mix(in_srgb,var(--ui-color-accent-main-primary)_70%,black)]!',
      'active:bg-[color-mix(in_srgb,var(--ui-color-accent-main-primary)_62%,black)]!'
    ].join(' '),
    risk: [
      'mt-5 flex flex-col gap-3 rounded-2xl px-4 py-4 sm:px-5',
      'border border-[color-mix(in_srgb,var(--ui-color-accent-main-alert)_36%,transparent)]',
      'bg-[color-mix(in_srgb,var(--ui-color-bg-content-primary)_60%,transparent)]',
      'text-(--ui-color-base-1) wrap-anywhere',
      '[&_a]:underline [&_a]:underline-offset-2 [&_a]:font-medium'
    ].join(' '),
    illustration: 'mb-4 flex justify-center w-full pointer-events-none [&>svg]:max-w-full',
    finePrint: 'mt-5 text-center text-sm leading-normal text-(--ui-color-base-2)',
    error: 'mt-4 font-medium text-(--ui-color-base-1)',
    cancel: 'text-(--ui-color-base-2)!',
    actions: '[[data-slot=wrapper]:has(>[data-slot=description])+&]:self-start ms-auto flex shrink-0 items-center gap-1.5 self-center min-h-6',
    closeWrapper: '',
    close: 'pointer-coarse:min-h-11 pointer-coarse:min-w-11'
  },
  variants: {
    warning: {
      true: {
        content: 'bg-[linear-gradient(155deg,color-mix(in_srgb,var(--ui-color-accent-main-alert)_18%,transparent),transparent_48%)]'
      }
    },
    illustrated: {
      true: {
        header: 'relative flex-col shrink-0 px-10 pt-7 pb-5 sm:px-12 pointer-coarse:px-14 sm:pointer-coarse:px-14',
        wrapper: 'items-center text-center min-h-0 min-w-0',
        actions: 'ms-0 w-full min-w-0 flex-wrap justify-center',
        closeWrapper: 'absolute top-3 end-3',
        title: 'w-full text-[22px] leading-tight text-balance',
        body: 'mx-auto w-full max-w-[26rem] text-[15px] text-(--ui-color-base-1) leading-normal [&_a]:wrap-anywhere'
      }
    },
    expanded: {
      true: {
        body: 'text-[15px] leading-relaxed',
        title: 'text-xl'
      }
    },
    decision: {
      true: {
        body: 'leading-relaxed'
      }
    },
    compact: {
      true: {
        content: 'overflow-y-auto',
        wrapper: 'min-w-0',
        title: 'leading-snug wrap-anywhere',
        body: 'wrap-anywhere',
        footer: [
          'grid grid-cols-2 items-stretch shrink-0',
          '*:min-w-0 *:h-auto *:min-h-(--ui-btn-height) pointer-coarse:*:min-h-11',
          '[&_[data-slot=baseLine]]:h-auto [&_[data-slot=label]]:h-auto',
          '[&_[data-slot=labelInner]]:whitespace-normal [&_[data-slot=labelInner]]:wrap-anywhere',
          '[&_[data-slot=labelInner]]:leading-snug [&_[data-slot=labelInner]]:py-1'
        ].join(' ')
      }
    },
    overlayBlur: {
      auto: { overlay: 'motion-safe:backdrop-blur-sm' },
      on: { overlay: 'backdrop-blur-sm' },
      off: { overlay: '' }
    },
    transition: {
      true: {
        overlay: 'motion-safe:data-[state=open]:animate-[fade-in_200ms_var(--ease-out)] motion-safe:data-[state=closed]:animate-[fade-out_200ms_var(--ease-out)]',
        content: 'motion-safe:data-[state=open]:animate-[scale-in_200ms_var(--ease-out)] motion-safe:data-[state=closed]:animate-[scale-out_200ms_var(--ease-out)]'
      }
    },
    fullscreen: {
      true: {
        content: 'inset-0',
        // header: 'border-b-1 border-b-(--ui-color-divider-default)',
        body: 'py-4'
      },
      false: {
        content: [
          'w-[calc(100vw-2rem)] max-w-[32rem]',
          'rounded-[calc(var(--ui-border-radius-2xl)+2px)] shadow-lg'
          // @memo see components/popup.css
          // 'ring ring-(--popup-window-border)'
        ].join(' '),
        contentWrapper: '' // overflow-hidden
      }
    },
    overlay: {
      true: {
        overlay: 'bg-[#003366]/20'
      }
    },
    scrollable: {
      true: {
        overlay: 'overflow-y-auto',
        content: 'relative'
      },
      false: {
        content: 'fixed',
        body: 'overflow-y-auto'
      }
    },
    scrollbarThin: {
      true: {
        contentWrapper: 'scrollbar-thin',
        body: 'scrollbar-thin'
      }
    },
    /**
     * Without `#footer` the body is the last zone: it carries the bottom padding the footer
     * would have, so buttons put in the body do not sit on the window's edge (#316).
     */
    useFooter: {
      false: { base: '' }
    },
    /**
     * Below 768px the modal is a bottom sheet (#298). Layout classes are in compoundVariants:
     * they depend on `fullscreen` and `scrollable`.
     */
    sheet: {
      true: { base: '' }
    }
  },
  compoundVariants: [
    {
      compact: true,
      fullscreen: false,
      expanded: false,
      illustrated: false,
      class: { content: 'max-w-[26rem]' }
    },
    {
      expanded: true,
      fullscreen: false,
      class: { content: 'max-w-3xl' }
    },
    {
      illustrated: true,
      fullscreen: false,
      class: { content: 'max-w-[32rem]' }
    },
    {
      illustrated: true,
      scrollable: false,
      class: {
        contentWrapper: 'min-h-32 overflow-y-auto!',
        body: 'flex-none overflow-visible!'
      }
    },
    {
      decision: true,
      illustrated: false,
      class: {
        contentWrapper: 'flex-none overflow-visible!',
        body: 'flex-none overflow-visible!'
      }
    },
    {
      decision: true,
      class: {
        footer: 'flex justify-center items-stretch *:max-w-full *:shrink'
      }
    },
    {
      compact: true,
      sheet: true,
      fullscreen: false,
      class: { footer: 'max-md:grid-cols-1' }
    },
    {
      // Let the overlay grow its grid row instead of clipping the top of a tall decision.
      decision: true,
      scrollable: true,
      fullscreen: false,
      class: { content: 'overflow-visible' }
    },
    // region sheet (#298) ////
    {
      sheet: true,
      fullscreen: false,
      class: {
        content: [
          'max-md:w-full! max-md:max-w-full!',
          'max-md:rounded-b-none!'
        ].join(' '),
        footer: 'max-md:flex-col max-md:items-stretch max-sm:pb-[calc(1rem+env(safe-area-inset-bottom,0px))] sm:max-md:pb-[calc(1.5rem+env(safe-area-inset-bottom,0px))]'
      }
    },
    {
      sheet: true,
      fullscreen: false,
      useFooter: false,
      class: {
        body: 'max-sm:pb-[calc(1rem+env(safe-area-inset-bottom,0px))] sm:max-md:pb-[calc(1.5rem+env(safe-area-inset-bottom,0px))]'
      }
    },
    {
      sheet: true,
      fullscreen: false,
      scrollable: false,
      class: {
        // a scrollable modal scrolls the overlay, not the body: no height limit there,
        // or content taller than the limit runs past the window's background
        content: 'max-md:top-auto! max-md:bottom-0! max-md:left-0! max-md:translate-x-0! max-md:translate-y-0! max-md:max-h-[90dvh]!'
      }
    },
    {
      sheet: true,
      fullscreen: false,
      scrollable: true,
      class: {
        overlay: 'max-md:place-items-end! max-md:p-0! max-md:pt-8!'
      }
    },
    {
      sheet: true,
      fullscreen: false,
      transition: true,
      class: {
        content: 'max-md:motion-safe:data-[state=open]:animate-[slide-in-from-bottom_200ms_var(--ease-out)]! max-md:motion-safe:data-[state=closed]:animate-[slide-out-to-bottom_200ms_var(--ease-out)]!'
      }
    },
    // endregion ////
    {
      // without `#footer` the body is the last zone and carries the footer's bottom padding (#316)
      useFooter: false,
      fullscreen: false,
      class: {
        body: 'pb-4 sm:pb-6'
      }
    },
    {
      scrollable: true,
      fullscreen: false,
      class: {
        overlay: 'grid place-items-center p-4 sm:py-8'
      }
    },
    {
      scrollable: false,
      fullscreen: false,
      class: {
        content: [
          'top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2',
          'max-h-[calc(100dvh-2rem)] sm:max-h-[calc(100dvh-4rem)]' // //  overflow-hidden
        ].join(' '),
        contentWrapper: 'overflow-hidden'
      }
    },
    {
      scrollable: false,
      fullscreen: true,
      class: {
        content: 'max-h-[calc(100dvh)]',
        contentWrapper: 'overflow-hidden'
      }
    }
  ],
  defaultVariants: {
    scrollbarThin: true,
    overlayBlur: 'auto',
    sheet: true,
    useFooter: false
  }
})
