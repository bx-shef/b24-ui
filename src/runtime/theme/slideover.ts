import { defineTheme } from '../utils/theme'
/**
 * Slideover
 * A dialog that slides in from any side of the screen.
 * ---
 * @link: /api_help/js_lib/sidepanel/index.php
 * @see `sidepanel` -> BX.SidePanel.Instance.open
 * @see src/runtime/theme/modal.ts
 */

const safeList = [
  'group-hover:rounded-full group-hover:border-1 group-hover:border-current'
].join(' ')

export default defineTheme({
  slots: {
    overlay: 'fixed inset-0 bg-linear-to-b from-[#00204e]/52 to-[#00204e]',
    content: [
      'base-mode',
      'fixed',
      'bg-[color:var(--b24ui-bg-overlay,var(--ui-color-gray-05))] dark:bg-[color:var(--b24ui-bg-overlay,var(--ui-color-bg-content-primary))]',
      'sm:shadow-lg',
      'flex flex-col focus:outline-none',
      'h-full',
      '[--sheet-gap:2rem] [--sheet-height:calc(var(--slideover-height,100dvh)-var(--sheet-gap)-env(safe-area-inset-top,0px))]',
      '[--sheet-bottom:calc(100dvh-var(--slideover-height,100dvh)-var(--slideover-offset,0px))]'
    ].join(' '),
    header: [
      'data-close-only:min-h-0 data-close-only:pb-0 data-close-only:border-b-0 shrink-0 max-h-[35%] overflow-auto rounded-t-[inherit] py-4 px-[var(--b24ui-gutter,calc(var(--spacing)*4))] sm:px-[var(--b24ui-gutter,calc(var(--spacing)*6))]',
      'flex items-center gap-x-3 gap-y-1.5'
    ].join(' '),
    wrapper: 'min-w-0 flex-1 wrap-anywhere has-[>[data-slot=description]]:self-start',
    body: [
      'w-full min-h-0 min-w-0',
      'flex-1 overflow-auto overscroll-contain px-[var(--b24ui-gutter,calc(var(--spacing)*4))] sm:px-[var(--b24ui-gutter,calc(var(--spacing)*6))]'
    ].join(' '),
    footer: [
      'mt-auto shrink-0 max-h-[35%] overflow-auto rounded-b-[inherit]',
      'base-mode',
      'bg-[color:var(--b24ui-bg-overlay,var(--ui-color-bg-content-primary))]',
      'flex flex-wrap items-center justify-end gap-3',
      'border-t border-t-1 border-t-(--ui-color-divider-less)',
      'shadow-top-md',
      'p-[var(--b24ui-gutter,calc(var(--spacing)*4))] sm:p-[var(--b24ui-gutter,calc(var(--spacing)*6))]'
    ].join(' '),
    title: [
      'font-[family-name:var(--b24ui-font-heading,var(--ui-font-family-primary))]',
      'text-label',
      'font-[number:var(--b24ui-font-weight-heading,var(--ui-font-weight-semi-bold))]',
      'mb-0',
      'text-(length:--ui-font-size-4xl)/[calc(var(--ui-font-size-4xl)+2px)]'
    ].join(' '),
    description: [
      'mt-1',
      'text-description',
      'text-(length:--ui-font-size-sm)'
    ].join(' '),
    externalActions: [
      'flex overflow-auto overscroll-contain [scrollbar-width:none]',
      '*:shrink-0 *:pointer-events-auto [&>*:focus-visible]:outline-offset-[-3px] [&>*:focus-visible]:outline-[length:var(--b24ui-focus-width,2px)] [&>*:focus-visible]:outline-current',
      '[&>*>[data-slot=baseLine]]:h-full [&>*>[data-slot=baseLine]]:px-0'
    ].join(' '),
    actions: '[[data-slot=wrapper]:has(>[data-slot=description])+&]:self-start ms-auto flex shrink-0 items-center gap-1.5 self-center min-h-6',
    close: 'pointer-coarse:min-h-11 pointer-coarse:min-w-11',
    closeLabel: 'truncate',
    customClose: 'w-auto! min-w-[43px] h-[36px]!',
    safeList
  },
  variants: {
    useFooter: {
      false: { body: 'pb-4 sm:pb-6' }
    },
    overlayBlur: {
      auto: {
        overlay: 'motion-safe:backdrop-blur-sm'
      },
      on: {
        overlay: 'backdrop-blur-sm'
      },
      off: {
        overlay: ''
      }
    },
    side: {
      top: {
        content: ''
      },
      right: {
        content: '', // sm:rounded-t-none
        header: 'min-h-(--b24ui-header-height)'
      },
      bottom: {
        content: ''
      },
      left: {
        content: '', // sm:rounded-t-none
        header: 'min-h-(--b24ui-header-height)'
      }
    },
    inset: {
      true: {
        content: 'rounded-[18px]'
      }
    },
    transition: {
      true: {
        overlay: 'motion-safe:data-[state=open]:animate-[fade-in_200ms_var(--ease-out)] motion-safe:data-[state=closed]:animate-[fade-out_200ms_var(--ease-out)]'
      }
    },
    sheet: {
      true: {
        content: [
          'max-md:inset-x-0! max-md:top-auto! max-md:bottom-[var(--sheet-bottom)]!',
          'max-md:w-full! max-md:max-w-full! max-md:h-[var(--sheet-height)]! max-md:max-h-full!',
          'max-md:rounded-t-[18px]! max-md:rounded-b-none!'
        ].join(' '),
        footer: 'max-md:flex-col max-md:flex-nowrap max-md:items-stretch max-md:*:shrink-0 max-sm:pb-[calc(1rem+env(safe-area-inset-bottom,0px))] sm:max-md:pb-[calc(1.5rem+env(safe-area-inset-bottom,0px))]'
      }
    },
    narrowSheet: {
      true: {
        content: [
          'max-[481px]:inset-x-0! max-[481px]:top-auto! max-[481px]:bottom-[var(--sheet-bottom)]!',
          'max-[481px]:w-full! max-[481px]:max-w-full! max-[481px]:h-[var(--sheet-height)]! max-[481px]:max-h-full!',
          'max-[481px]:rounded-t-[18px]! max-[481px]:rounded-b-none!'
        ].join(' '),
        footer: 'max-[481px]:flex-col max-[481px]:flex-nowrap max-[481px]:items-stretch max-[481px]:*:shrink-0 max-[481px]:pb-[calc(1rem+env(safe-area-inset-bottom,0px))]'
      }
    }
  },
  compoundVariants: [
    // region side && inset ////
    {
      side: 'top',
      inset: true,
      class: {
        content: 'max-h-[calc(100%-2rem)] inset-x-4 top-4'
      }
    },
    {
      side: 'top',
      inset: false,
      class: {
        content: 'max-h-full inset-x-0 top-0'
      }
    },
    {
      side: 'right',
      inset: true,
      class: {
        content: 'w-[calc(100%-2rem)] max-h-[calc(100%-2rem)] inset-y-4 right-4 '
      }
    },
    {
      side: 'bottom',
      inset: true,
      class: {
        content: 'max-h-[calc(100%-2rem)] w-[calc(100%-2rem)] end-4 bottom-4'
      }
    },
    {
      side: 'left',
      inset: true,
      class: {
        content: 'w-[calc(100%-2rem)] max-h-[calc(100%-2rem)] inset-y-4 left-4'
      }
    },
    // Allow the host to reserve space for its own navigation. Keep the
    // controls in the same focus scope and outside the scrolling body.
    {
      side: ['right', 'bottom', 'left'],
      inset: false,
      class: {
        content: [
          '[--sheet-gap:40px] pointer-coarse:[--sheet-gap:48px]',
          '[--panel-top:calc(16px+env(safe-area-inset-top,0px))]',
          'top-[calc(var(--panel-top)+var(--slideover-offset,0px))] bottom-0 rounded-t-[18px]',
          'h-[calc(var(--slideover-height,100dvh)-var(--panel-top))]',
          'w-[calc(100%-var(--panel-left)-var(--panel-right))]'
        ].join(' '),
        externalActions: [
          'absolute top-[17px] max-h-[calc(100%-17px)] flex-col gap-[10px] pointer-events-none',
          '*:max-w-full *:w-[36px] *:h-[28px] pointer-coarse:*:min-h-[44px] pointer-coarse:*:min-w-[44px]!',
          '[&>[data-slot=close]]:w-auto [&>[data-slot=close]]:min-w-[43px] [&>[data-slot=close]]:h-[36px]'
        ].join(' ')
      }
    },
    {
      side: ['right', 'bottom'],
      inset: false,
      class: {
        content: [
          '[--panel-left:max(65px,var(--b24ui-slideover-left,0px),calc(44px+env(safe-area-inset-left,0px)))]',
          '[--panel-right:max(var(--b24ui-slideover-right,0px),env(safe-area-inset-right,0px))]',
          'right-(--panel-right)'
        ].join(' '),
        externalActions: 'right-full items-end max-w-[calc(var(--panel-left)-env(safe-area-inset-left,0px))] *:rounded-l-full *:rounded-r-none'
      }
    },
    {
      side: 'left',
      inset: false,
      class: {
        content: [
          '[--panel-right:max(65px,var(--b24ui-slideover-right,0px),calc(44px+env(safe-area-inset-right,0px)))]',
          '[--panel-left:max(var(--b24ui-slideover-left,0px),env(safe-area-inset-left,0px))]',
          'left-(--panel-left)'
        ].join(' '),
        externalActions: 'left-full items-start max-w-[calc(var(--panel-right)-env(safe-area-inset-right,0px))] *:rounded-r-full *:rounded-l-none',
        close: '[&>div]:flex-row-reverse'
      }
    },
    {
      inset: true,
      class: {
        externalActions: 'ms-4 me-16 mt-4 gap-2 shrink-0'
      }
    },
    {
      side: 'top',
      class: {
        externalActions: 'ms-4 me-16 mt-4 gap-2 shrink-0'
      }
    },
    // endregion ////
    // region transition ////
    {
      transition: true,
      side: 'top',
      class: {
        content: 'motion-safe:data-[state=open]:animate-[slide-in-from-top_200ms_var(--ease-out)] motion-safe:data-[state=closed]:animate-[slide-out-to-top_200ms_var(--ease-out)]'
      }
    },
    {
      transition: true,
      side: 'right',
      class: {
        content: 'motion-safe:data-[state=open]:animate-[slide-in-from-right_200ms_var(--ease-out)] motion-safe:data-[state=closed]:animate-[slide-out-to-right_200ms_var(--ease-out)]'
      }
    },
    {
      transition: true,
      side: 'bottom',
      class: {
        content: 'motion-safe:data-[state=open]:animate-[slide-in-from-bottom_200ms_var(--ease-out)] motion-safe:data-[state=closed]:animate-[slide-out-to-bottom_200ms_var(--ease-out)]'
      }
    },
    {
      transition: true,
      side: 'left',
      class: {
        content: 'motion-safe:data-[state=open]:animate-[slide-in-from-left_200ms_var(--ease-out)] motion-safe:data-[state=closed]:animate-[slide-out-to-left_200ms_var(--ease-out)]'
      }
    },
    // endregion ////
    // region sheet (#298) ////
    {
      // Without a footer the body owns the bottom inset.
      sheet: true,
      useFooter: false,
      class: {
        body: 'max-sm:pb-[calc(1rem+env(safe-area-inset-bottom,0px))] sm:max-md:pb-[calc(1.5rem+env(safe-area-inset-bottom,0px))]'
      }
    },
    {
      sheet: true,
      transition: true,
      class: {
        content: 'max-md:motion-safe:data-[state=open]:animate-[slide-in-from-bottom_200ms_var(--ease-out)]! max-md:motion-safe:data-[state=closed]:animate-[slide-out-to-bottom_200ms_var(--ease-out)]!'
      }
    },
    {
      narrowSheet: true,
      useFooter: false,
      class: {
        body: 'max-[481px]:pb-[calc(1rem+env(safe-area-inset-bottom,0px))]'
      }
    },
    {
      narrowSheet: true,
      transition: true,
      class: {
        content: 'max-[481px]:motion-safe:data-[state=open]:animate-[slide-in-from-bottom_200ms_var(--ease-out)]! max-[481px]:motion-safe:data-[state=closed]:animate-[slide-out-to-bottom_200ms_var(--ease-out)]!'
      }
    },
    {
      sheet: true,
      side: ['right', 'bottom', 'left'],
      inset: false,
      class: {
        closeLabel: 'max-md:hidden',
        customClose: 'max-md:min-w-fit',
        externalActions: [
          'max-md:left-[max(18px,env(safe-area-inset-left,0px))]! max-md:right-[max(18px,env(safe-area-inset-right,0px))]! max-md:top-auto! max-md:bottom-full max-md:max-h-full! max-md:max-w-full!',
          'max-md:flex-row max-md:gap-[8px] max-md:*:w-[44px]! max-md:*:h-[36px]!',
          'max-md:*:rounded-t-[22px]! max-md:*:rounded-b-none!'
        ].join(' ')
      }
    },
    {
      narrowSheet: true,
      side: ['right', 'bottom', 'left'],
      inset: false,
      class: {
        closeLabel: 'max-[481px]:hidden',
        customClose: 'max-[481px]:min-w-fit',
        externalActions: [
          'max-[481px]:left-[max(18px,env(safe-area-inset-left,0px))]! max-[481px]:right-[max(18px,env(safe-area-inset-right,0px))]! max-[481px]:top-auto! max-[481px]:bottom-full max-[481px]:max-h-full! max-[481px]:max-w-full!',
          'max-[481px]:flex-row max-[481px]:gap-[8px] max-[481px]:*:w-[44px]! max-[481px]:*:h-[36px]!',
          'max-[481px]:*:rounded-t-[22px]! max-[481px]:*:rounded-b-none!'
        ].join(' ')
      }
    }
    // endregion ////
  ],
  defaultVariants: {
    side: 'bottom',
    overlayBlur: 'off',
    sheet: true,
    useFooter: false
  }
})
