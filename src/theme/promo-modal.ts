export default {
  slots: {
    content: [
      'max-w-3xl overflow-hidden',
      'bg-[radial-gradient(ellipse_at_top_right,color-mix(in_srgb,var(--ui-color-accent-main-primary)_16%,transparent),transparent_75%)]',
      'bitrix-mobile:w-full! bitrix-mobile:max-w-full! bitrix-mobile:rounded-b-none!',
      'bitrix-mobile:top-auto! bitrix-mobile:bottom-0! bitrix-mobile:left-0! bitrix-mobile:translate-x-0! bitrix-mobile:translate-y-0! bitrix-mobile:max-h-[90dvh]!',
      'bitrix-mobile:motion-safe:data-[state=open]:animate-[slide-in-from-bottom_200ms_var(--ease-out)]! bitrix-mobile:motion-safe:data-[state=closed]:animate-[slide-out-to-bottom_200ms_var(--ease-out)]!'
    ].join(' '),
    root: [
      'flex flex-row-reverse items-center gap-6 p-10',
      'max-md:flex-col max-md:gap-2 max-md:p-6 max-md:pb-[calc(1.5rem+env(safe-area-inset-bottom,0px))]',
      'bitrix-mobile:flex-col bitrix-mobile:gap-2 bitrix-mobile:p-6 bitrix-mobile:pb-[calc(1.5rem+env(safe-area-inset-bottom,0px))]'
    ].join(' '),
    wrapper: 'min-w-0 w-full wrap-anywhere text-start',
    title: 'text-label text-3xl font-bold leading-tight max-md:text-2xl',
    subtitle: 'mt-2 text-label text-lg font-medium leading-snug',
    body: 'mt-3 text-description text-base leading-relaxed',
    actions: 'mt-6 flex flex-wrap gap-3 max-md:flex-col bitrix-mobile:flex-col',
    character: 'shrink-0 w-64 max-md:w-40 bitrix-mobile:w-40 text-(--ui-color-accent-main-primary)',
    hand: 'origin-[177px_128px]',
    close: 'pointer-coarse:min-h-11 pointer-coarse:min-w-11'
  },
  variants: {
    animation: {
      wave: { hand: 'motion-safe:animate-[promo-wave_1.6s_ease-in-out_250ms]' },
      float: { character: 'motion-safe:animate-[promo-float_2.4s_ease-in-out_2]' },
      none: {}
    }
  },
  defaultVariants: {
    animation: 'wave'
  }
}
