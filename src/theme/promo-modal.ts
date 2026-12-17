export default {
  slots: {
    content: 'bg-[radial-gradient(ellipse_at_top_right,color-mix(in_srgb,var(--ui-color-accent-main-primary)_16%,transparent),transparent_75%)]',
    root: 'flex items-center',
    wrapper: 'min-w-0 w-full wrap-anywhere text-start',
    title: 'text-label text-3xl font-bold leading-tight max-md:text-2xl',
    subtitle: 'mt-1 text-label text-lg font-medium leading-snug',
    body: 'mt-4 text-description text-base leading-relaxed',
    actions: 'mt-6 flex flex-wrap gap-3',
    character: 'shrink-0 text-(--ui-color-accent-main-primary)',
    phone: 'origin-[153px_144px]',
    mouth: 'origin-[110px_107px]',
    hand: 'origin-[177px_128px]',
    close: 'pointer-coarse:min-h-11 pointer-coarse:min-w-11'
  },
  variants: {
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
    },
    animation: {
      phone: {
        phone: 'motion-safe:animate-[promo-phone_4.6s_ease-in-out_both]',
        mouth: 'motion-safe:animate-[promo-talk_420ms_ease-in-out_1s_6]'
      },
      wave: { hand: 'motion-safe:animate-[promo-wave_1.6s_ease-in-out_250ms]' },
      float: { character: 'motion-safe:animate-[promo-float_2.4s_ease-in-out_2]' },
      none: {}
    }
  },
  defaultVariants: {
    animation: 'wave'
  }
}
