import { defineTheme } from '../utils/theme'

export default defineTheme({
  slots: {
    overlay: '',
    handle: '',
    content: 'bg-[radial-gradient(ellipse_at_top_right,color-mix(in_srgb,var(--ui-color-accent-main-primary)_16%,transparent),transparent_75%)]',
    contentWrapper: 'min-h-0 overflow-hidden',
    container: 'gap-0 p-0 sm:p-0 pb-0 sm:pb-0',
    header: 'absolute top-2 end-2 min-h-0 p-0 sm:px-0 z-1',
    headerWrapper: 'sr-only',
    panelBody: 'flex flex-col overflow-y-auto p-0 sm:px-0 sm:pb-0 max-sm:pb-0 sm:max-md:pb-0',
    root: 'flex min-h-0 items-center px-4 sm:px-6 pt-10',
    wrapper: 'flex flex-col min-h-0 min-w-0 w-full wrap-anywhere text-start',
    title: 'text-label text-3xl font-bold leading-tight max-md:text-2xl',
    subtitle: 'mt-1 text-label text-lg font-medium leading-snug',
    body: 'mt-4 min-h-[1lh] overflow-y-auto text-description text-base leading-relaxed',
    footer: 'shrink-0 px-4 py-4 sm:px-6 sm:py-6',
    actions: [
      'w-full flex flex-wrap justify-end gap-3 *:max-w-full pointer-coarse:*:min-h-11',
      '[--b24ui-btn-filled-background:color-mix(in_srgb,var(--ui-color-accent-main-primary)_72%,black)]',
      '[&>.--style-plain-no-accent]:text-(--ui-color-base-2)!'
    ].join(' '),
    character: 'shrink-0 max-w-full',
    cornflowerWrapper: 'overflow-clip',
    cornflower: 'block w-full h-auto aspect-10/9',
    petal: 'origin-center',
    close: 'text-(--ui-color-base-2)! pointer-coarse:min-h-11 pointer-coarse:min-w-11'
  },
  variants: {
    useFooter: {
      true: { contentWrapper: 'min-h-32' },
      false: { panelBody: 'pb-4 sm:pb-6' }
    },
    size: {
      sm: { content: 'max-w-xl', character: 'w-44' },
      md: { content: 'max-w-3xl', character: 'w-64' },
      lg: { content: 'max-w-5xl', character: 'w-72' }
    },
    characterPosition: {
      start: { root: 'flex-row gap-6', wrapper: 'self-stretch justify-center-safe' },
      end: { root: 'flex-row-reverse gap-6', wrapper: 'self-stretch justify-center-safe' },
      top: { root: 'flex-col gap-2' }
    },
    character: {
      false: { root: 'gap-0 pointer-coarse:pt-14' }
    },
    animation: {
      true: {
        cornflower: 'motion-safe:animate-[promo-cornflower_3.6s_ease-in-out]',
        petal: 'motion-safe:animate-[promo-petal_2.6s_ease-in-out_backwards]'
      }
    },
    variant: {
      promo: {},
      error: {
        content: 'bg-[radial-gradient(ellipse_at_top_right,color-mix(in_srgb,var(--ui-color-accent-main-alert)_14%,transparent),transparent_70%)]',
        wrapper: 'text-center',
        title: 'text-xl max-md:text-xl font-semibold',
        body: 'mt-2 text-sm leading-5',
        actions: 'justify-center items-center'
      }
    },
    scrollable: {
      true: { contentWrapper: 'flex-none overflow-visible', panelBody: 'flex-none overflow-visible' },
      false: { content: 'overflow-y-auto' }
    },
    scrollbarThin: {
      true: { body: 'scrollbar-thin' }
    },
    overflowing: {
      true: { footer: 'border-t border-(--ui-color-base-5)' }
    },
    mobile: {
      true: {
        // The Vaul overscroll backdrop would add two empty panel heights to the scroll range.
        content: 'max-w-full rounded-t-2xl after:hidden',
        footer: 'pb-[calc(1rem+env(safe-area-inset-bottom,0px))] sm:pb-[calc(1.5rem+env(safe-area-inset-bottom,0px))]',
        actions: 'flex-col *:w-full',
        character: 'w-40'
      },
      false: {
        root: 'sm:px-10',
        footer: 'sm:px-10'
      }
    }
  },
  compoundVariants: [
    { variant: 'error', mobile: false, class: { content: 'max-w-[380px]', root: 'sm:px-6', footer: 'sm:px-6' } },
    { variant: 'error', mobile: false, character: true, class: { root: 'pt-6' } },
    { variant: 'error', character: true, class: { character: 'w-36 text-(--ui-color-accent-main-alert)' } },
    { variant: 'error', mobile: true, class: { actions: '*:w-auto' } },
    {
      mobile: true,
      useFooter: false,
      class: { panelBody: 'max-sm:pb-[calc(1rem+env(safe-area-inset-bottom,0px))] sm:pb-[calc(1.5rem+env(safe-area-inset-bottom,0px))] sm:max-md:pb-[calc(1.5rem+env(safe-area-inset-bottom,0px))]' }
    },
    { mobile: true, character: true, class: { root: 'pt-2' } }
  ]
})
