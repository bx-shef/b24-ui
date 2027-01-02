import { defineTheme } from '../utils/theme'
/**
 * Drawer
 * A toggleable drawer with fluid enter/exit transitions.
 * ---
 */
export default defineTheme({
  slots: {
    overlay: 'fixed inset-0 data-[state=open]:animate-[fade-in_300ms_var(--ease-out)] data-[state=closed]:animate-[fade-out_300ms_var(--ease-out)]',
    // The component sets `--drawer-stack*` and `--drawer-own-width`, reka-ui sets `--drawer-swipe-*` and
    // `--drawer-snap-point-offset`, which it registers as non-inherited, so `--snap-offset` passes it down,
    // negative on top drawers.
    content: 'group/drawer fixed base-mode bg-[color:var(--b24ui-bg-overlay,var(--ui-color-bg-content-primary))] ring ring-(--ui-color-divider-default) flex focus:outline-none [interpolate-size:allow-keywords] transition-[translate,scale,height,width,filter,clip-path] duration-300 ease-out data-[swiping]:duration-0 data-[swiping]:cursor-grabbing [--bleed:3rem] [--snap-offset:var(--drawer-snap-point-offset,0px)] [--stack:max(0,calc(var(--drawer-stack,0)-var(--drawer-swipe-progress,0)))] scale-[calc(1-var(--stack)*0.05)] data-[stacked]:brightness-95 data-[stacked]:overflow-hidden after:pointer-events-none after:absolute after:bg-inherit',
    handle: 'relative flex shrink-0 before:absolute cursor-grab active:cursor-grabbing group-data-swiping/drawer:cursor-grabbing transition-opacity ease-out group-data-stacked/drawer:opacity-0 after:shrink-0 after:rounded-full after:bg-(--ui-color-divider-default) after:opacity-70 after:transition-opacity after:ease-out hover:after:opacity-100 active:after:opacity-100',
    // Fades back in once the drawer has grown back, so nothing moves while visible.
    container: 'w-full flex-1 min-h-0 flex flex-col gap-4 p-[var(--b24ui-gutter,calc(var(--spacing)*4))] sm:p-[var(--b24ui-gutter,calc(var(--spacing)*6))] overflow-y-auto transition-opacity duration-300 ease-out delay-200 group-data-stacked/drawer:opacity-0 group-data-stacked/drawer:delay-0 group-data-stacked/drawer:duration-100',
    header: 'shrink-0 flex items-center gap-1.5 min-h-6',
    wrapper: 'min-w-0 flex-1',
    title: [
      'font-[family-name:var(--b24ui-font-heading,var(--ui-font-family-primary))]',
      'text-label',
      'font-[number:var(--b24ui-font-weight-heading,var(--ui-font-weight-medium))]',
      'mb-0',
      'text-[calc(var(--ui-font-size-2xl)+2px)]/(--ui-font-size-2xl)'
    ].join(' '),
    description: [
      'mt-1',
      'text-description',
      'text-(length:--ui-font-size-sm)'
    ].join(' '),
    actions: '[[data-slot=wrapper]:has(>[data-slot=description])+&]:self-start flex items-center gap-1.5 shrink-0 min-h-6 ms-auto',
    // Let the container scroll as a fallback when the keyboard leaves too little room for the fixed zones.
    body: 'min-h-11 empty:min-h-0 flex-1 overflow-y-auto',
    footer: 'shrink-0 flex flex-col gap-3 md:flex-row md:flex-wrap md:items-center md:justify-end',
    close: 'pointer-coarse:min-h-11 pointer-coarse:min-w-11'
  },
  variants: {
    overlayBlur: {
      auto: { overlay: 'motion-safe:backdrop-blur-sm' },
      on: { overlay: 'backdrop-blur-sm' },
      off: { overlay: '' }
    },
    scrollbarThin: {
      true: {
        body: 'scrollbar-thin'
      }
    },
    overlay: {
      true: {
        overlay: 'bg-[#003366]/20'
      }
    },
    side: {
      top: {
        content: 'inset-x-0 top-0 origin-bottom rounded-b-lg h-(--drawer-content-height,auto) data-[stacked]:h-(--drawer-stack-height) max-h-[96%] flex-col-reverse translate-y-[calc(var(--snap-offset,0px)+var(--drawer-swipe-movement-y,0px)+var(--stack)*1rem)] after:inset-x-0 after:bottom-full after:h-(--bleed) data-[state=open]:animate-[slide-in-from-top_300ms_var(--ease-out)] data-[state=closed]:animate-[slide-out-to-top_300ms_var(--ease-out)]',
        handle: 'w-full justify-center pb-2 before:inset-x-0 before:bottom-0 before:-top-4 after:w-12 after:h-1.5',
        container: '-mt-(--snap-offset,0px)'
      },
      right: {
        content: 'inset-y-0 right-0 origin-left rounded-l-lg max-w-[calc(100%-2rem)] flex-row rtl:flex-row-reverse [--stack-shift:calc(var(--drawer-own-width,0px)-var(--drawer-stack-width,0px))] translate-x-[calc(var(--drawer-swipe-movement-x,0px)-var(--stack)*1rem+var(--stack-shift))] data-[stacked]:[clip-path:inset(-1rem_max(0px,var(--stack-shift))_-1rem_-1rem)] after:inset-y-0 after:left-full after:w-(--bleed) data-[state=open]:animate-[slide-in-from-right_300ms_var(--ease-out)] data-[state=closed]:animate-[slide-out-to-right_300ms_var(--ease-out)]',
        handle: 'h-full items-center pl-2 before:inset-y-0 before:left-0 before:-right-4 after:h-12 after:w-1.5'
      },
      bottom: {
        content: 'inset-x-0 bottom-0 origin-top rounded-t-lg h-(--drawer-content-height,auto) data-[stacked]:h-(--drawer-stack-height) max-h-[96%] flex-col translate-y-[calc(var(--snap-offset,0px)+var(--drawer-swipe-movement-y,0px)-var(--stack)*1rem)] after:inset-x-0 after:top-full after:h-(--bleed) data-[state=open]:animate-[slide-in-from-bottom_300ms_var(--ease-out)] data-[state=closed]:animate-[slide-out-to-bottom_300ms_var(--ease-out)]',
        handle: 'w-full justify-center pt-2 before:inset-x-0 before:top-0 before:-bottom-4 after:w-12 after:h-1.5',
        container: 'mb-(--snap-offset,0px)'
      },
      left: {
        content: 'inset-y-0 left-0 origin-right rounded-r-lg max-w-[calc(100%-2rem)] flex-row-reverse rtl:flex-row [--stack-shift:calc(var(--drawer-own-width,0px)-var(--drawer-stack-width,0px))] translate-x-[calc(var(--drawer-swipe-movement-x,0px)+var(--stack)*1rem-var(--stack-shift))] data-[stacked]:[clip-path:inset(-1rem_-1rem_-1rem_max(0px,var(--stack-shift)))] after:inset-y-0 after:right-full after:w-(--bleed) data-[state=open]:animate-[slide-in-from-left_300ms_var(--ease-out)] data-[state=closed]:animate-[slide-out-to-left_300ms_var(--ease-out)]',
        handle: 'h-full items-center pr-2 before:inset-y-0 before:right-0 before:-left-4 after:h-12 after:w-1.5'
      }
    },
    inset: {
      true: {
        // The initial transform clears the margin during the slide animation.
        content: 'm-4 max-h-[calc(100%-2rem)] rounded-lg overflow-hidden [--bleed:0px] [--initial-transform:calc(100%+1.5rem)] after:content-none'
      }
    },
    snapPoints: {
      true: {
        content: '[--drawer-content-height:100%]'
      }
    }
  },
  compoundVariants: [
    // Clip only this drawer's visible part. A nested drawer may inherit the parent's offset.
    {
      inset: true,
      snapPoints: true,
      class: {
        content: `[--snap-clip:calc(var(--snap-offset)+var(--drawer-swipe-movement-y,0px))] after:content-[''] [clip-path:inset(calc(max(0px,-1*var(--snap-clip))-1px)_-1px_calc(max(0px,var(--snap-clip))-1px)_-1px_round_calc(--theme(--radius-lg)+1px))] after:top-[max(0px,-1*var(--snap-clip))] after:bottom-[max(0px,var(--snap-clip))] after:h-auto after:rounded-[inherit] after:bg-transparent after:[box-shadow:inherit]`
      }
    },
    {
      side: ['bottom', 'left', 'right'],
      inset: false,
      class: {
        container: 'pb-[calc(1rem+env(safe-area-inset-bottom,0px))] sm:pb-[calc(1.5rem+env(safe-area-inset-bottom,0px))]'
      }
    }
  ]
})
