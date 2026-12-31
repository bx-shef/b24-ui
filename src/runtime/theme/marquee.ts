import { defineTheme } from '../utils/theme'
/**
 * Marquee
 * An infinite scrolling strip of content (logos, reviews, screenshots).
 * ---
 * Ported from nuxt/ui v4 `src/runtime/theme/marquee.ts` as is, keyframes
 * `marquee`, `marquee-rtl` and `marquee-vertical` included (`keyframes.css`).
 * One token: the overlay fades from `bg-default` upstream, here from the
 * page background `--ui-color-bg-content-primary`.
 */
export default defineTheme({
  slots: {
    root: 'group relative flex items-center overflow-hidden gap-(--gap) [--gap:--spacing(16)] [--duration:20s]',
    content: 'flex items-center shrink-0 justify-around gap-(--gap) min-w-max'
  },
  variants: {
    orientation: {
      horizontal: {
        content: 'w-full'
      },
      vertical: {
        content: 'h-full'
      }
    },
    pauseOnHover: {
      true: {
        content: 'group-hover:[animation-play-state:paused]'
      }
    },
    reverse: {
      true: {
        content: '![animation-direction:reverse]'
      }
    },
    overlay: {
      true: {
        root: `before:absolute before:pointer-events-none before:content-[''] before:z-2 before:from-(--ui-color-bg-content-primary) before:to-transparent after:absolute after:pointer-events-none after:content-[''] after:z-2 after:from-(--ui-color-bg-content-primary) after:to-transparent`
      }
    }
  },
  compoundVariants: [{
    orientation: 'horizontal',
    class: {
      root: 'flex-row',
      content: 'flex-row motion-safe:animate-[marquee_var(--duration)_linear_infinite] motion-safe:rtl:animate-[marquee-rtl_var(--duration)_linear_infinite] backface-hidden'
    }
  }, {
    orientation: 'horizontal',
    overlay: true,
    class: {
      root: 'before:inset-y-0 before:start-0 before:h-full before:w-1/3 before:bg-linear-to-r rtl:before:bg-linear-to-l after:inset-y-0 after:end-0 after:h-full after:w-1/3 after:bg-linear-to-l rtl:after:bg-linear-to-r backface-hidden'
    }
  }, {
    orientation: 'vertical',
    class: {
      root: 'flex-col',
      content: 'flex-col motion-safe:animate-[marquee-vertical_var(--duration)_linear_infinite] h-[fit-content] backface-hidden'
    }
  }, {
    orientation: 'vertical',
    overlay: true,
    class: {
      root: 'before:inset-x-0 before:top-0 before:w-full before:h-1/3 before:bg-linear-to-b after:inset-x-0 after:bottom-0 after:w-full after:h-1/3 after:bg-linear-to-t backface-hidden'
    }
  }]
})
