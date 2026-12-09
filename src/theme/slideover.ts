/**
 * Slideover
 * A dialog that slides in from any side of the screen.
 * ---
 * @link: /api_help/js_lib/sidepanel/index.php
 * @see `sidepanel` -> BX.SidePanel.Instance.open
 * @see src/theme/modal.ts
 */

const safeList = [
  'group-hover:rounded-full group-hover:border-1 group-hover:border-current'
].join(' ')

export default {
  slots: {
    overlay: 'fixed inset-0 bg-linear-to-b from-[#00204e]/52 to-[#00204e]',
    content: [
      'base-mode',
      'fixed',
      'bg-(--ui-color-gray-05) dark:bg-(--ui-color-base-black-fixed)',
      'sm:shadow-lg',
      'flex flex-col focus:outline-none',
      'h-full'
    ].join(' '),
    header: [
      'py-5 px-5',
      'flex items-center gap-x-3 gap-y-1.5'
      // 'overflow-hidden'
    ].join(' '),
    wrapper: '',
    body: [
      'size-full',
      'flex-1 overflow-y-auto pb-2.5 px-5'
    ].join(' '),
    footer: [
      'absolute inset-x-0 bottom-0',
      'base-mode',
      'bg-(--ui-color-bg-content-primary)',
      'flex items-center justify-center gap-2.5', //
      'border-t border-t-1 border-t-(--ui-color-divider-less)',
      'shadow-top-md',
      'py-[13px] px-[13px]' //  pr-(--scrollbar-width)
    ].join(' '),
    title: [
      'font-[family-name:var(--ui-font-family-primary)]',
      'text-label',
      'font-(--ui-font-weight-semi-bold)',
      'mb-0',
      'text-(length:--ui-font-size-4xl)/[calc(var(--ui-font-size-4xl)+2px)]'
    ].join(' '),
    description: [
      'mt-1',
      'text-description',
      'text-(length:--ui-font-size-sm)'
    ].join(' '),
    close: 'absolute',
    safeList
  },
  variants: {
    useFooter: {
      true: {
        body: 'mb-[64px]'
      }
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
        header: 'py-1 min-h-(--b24ui-header-height)'
      },
      bottom: {
        content: ''
      },
      left: {
        content: '', // sm:rounded-t-none
        header: 'py-1 min-h-(--b24ui-header-height)'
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
    /**
     * Below 768px, whatever the `side`, the slideover is a tall bottom sheet (#298):
     * full width, `100dvh - 2rem` high, rounded top, the close button inside the panel.
     */
    sheet: {
      true: {
        content: [
          'max-md:inset-x-0! max-md:top-auto! max-md:bottom-0!',
          'max-md:w-full! max-md:h-[calc(100dvh-2rem)]! max-md:max-h-full!',
          'max-md:rounded-t-[18px]! max-md:rounded-b-none!'
        ].join(' '),
        // without `#footer` the body is the last zone and keeps clear of the home indicator
        body: 'max-md:pb-[max(0.625rem,env(safe-area-inset-bottom))]',
        footer: 'max-md:pb-[max(13px,env(safe-area-inset-bottom))]'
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
      side: 'right',
      inset: false,
      class: {
        content: 'w-[calc(100%-60px)] sm:w-[calc(100%-150px)] inset-y-0 right-0'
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
      side: 'bottom',
      inset: false,
      class: {
        content: [
          'max-h-full sm:max-h-[calc(100%-18px)] right-[5px] top-0 sm:top-4.5 bottom-0',
          'w-[calc(100%-60px-5px)] sm:w-[calc(100%-150px-70px)]',
          'sm:rounded-t-[18px]'
        ].join(' ')
      }
    },
    {
      side: 'left',
      inset: true,
      class: {
        content: 'w-[calc(100%-2rem)] max-h-[calc(100%-2rem)] inset-y-4 left-4'
      }
    },
    {
      side: 'left',
      inset: false,
      class: {
        content: 'w-[calc(100%-60px)] sm:w-[calc(100%-150px)] inset-y-0 left-0'
      }
    },
    // endregion ////
    // region bottom & footer -> min-h ////
    // endregion ////
    // region btn.close ////
    {
      side: ['right', 'bottom'],
      inset: false,
      class: {
        close: [
          'pl-1.5 pr-[4px]',
          'top-[17px] -translate-x-full left-0',
          'rounded-l-full'
        ].join(' ')
      }
    },
    {
      side: 'left',
      inset: false,
      class: {
        close: [
          'pr-1.5 pl-[4px]',
          'top-[17px] translate-x-full right-0',
          'rounded-r-full',
          '[&>div]:flex-row-reverse'
        ].join(' ')
      }
    },
    {
      // side: 'top',
      inset: true,
      class: {
        close: 'top-4 end-4'
      }
    },
    {
      side: 'top',
      class: {
        close: 'top-4 end-4'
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
      // the footer grows by the safe area beyond its 13px padding: the body clears it by as much
      sheet: true,
      useFooter: true,
      class: {
        body: 'max-md:mb-[calc(64px_+_max(0px,env(safe-area-inset-bottom)_-_13px))]! max-md:pb-2.5!'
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
      // the close button that hangs outside the panel on a side panel goes inside the sheet
      sheet: true,
      side: ['right', 'bottom', 'left'],
      inset: false,
      class: {
        // physical sides, as the desktop placement of this button
        close: 'max-md:top-3! max-md:left-auto! max-md:right-3! max-md:translate-x-0! max-md:px-1! max-md:rounded-full! max-md:z-10',
        header: 'max-md:pr-14'
      }
    }
    // endregion ////
  ],
  defaultVariants: {
    side: 'bottom',
    overlayBlur: 'off',
    sheet: true
  }
}
