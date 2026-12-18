export default {
  slots: {
    content: 'bg-[radial-gradient(ellipse_at_top_right,color-mix(in_srgb,var(--ui-color-accent-main-primary)_16%,transparent),transparent_75%)]',
    container: 'p-0 sm:p-0',
    header: 'absolute top-2 end-2 min-h-0 p-0 sm:px-0 z-1',
    headerWrapper: 'sr-only',
    panelBody: 'p-0 sm:px-0 sm:pb-0 max-sm:pb-0 sm:max-md:pb-0',
    root: 'flex items-center',
    wrapper: 'min-w-0 w-full wrap-anywhere text-start',
    title: 'text-label text-3xl font-bold leading-tight max-md:text-2xl',
    subtitle: 'mt-1 text-label text-lg font-medium leading-snug',
    body: 'mt-4 text-description text-base leading-relaxed',
    actions: 'mt-6 flex flex-wrap gap-3',
    character: 'shrink-0',
    cornflower: 'block w-full h-auto aspect-10/9 motion-safe:animate-[promo-cornflower_3.6s_ease-in-out]',
    petal: 'origin-center motion-safe:animate-[promo-petal_2.6s_ease-in-out_backwards]',
    close: 'pointer-coarse:min-h-11 pointer-coarse:min-w-11'
  },
  variants: {
    builtIn: {
      true: {
        character: 'overflow-clip'
      }
    },
    mobile: {
      true: {
        content: 'rounded-t-2xl',
        root: 'flex-col gap-2 px-6 pt-2 pb-[calc(1.5rem+env(safe-area-inset-bottom,0px))]',
        actions: 'flex-col',
        character: 'w-40'
      },
      false: {
        content: 'max-w-3xl overflow-hidden',
        root: 'flex-row-reverse gap-6 p-10',
        character: 'w-64'
      }
    }
  }
}
