import { defineTheme } from '../utils/theme'
/**
 * Toaster
 * ---
 * @see src/runtime/theme/toast.ts
 */

export default defineTheme({
  slots: {
    viewport: 'fixed flex flex-col w-[calc(100%-2rem)] sm:w-[384px] z-[100] data-[expanded=true]:h-(--height) focus:outline-none mr-(--scrollbar-width)',
    base: 'pointer-events-auto absolute inset-x-0 z-(--index) transform-(--transform) motion-reduce:starting:opacity-0 min-h-[calc(var(--height)*1px)] max-h-[calc(var(--height)*1px)] data-[collapsed=true]:data-[front=false]:min-h-(--front-height) data-[collapsed=true]:data-[front=false]:max-h-(--front-height) data-[collapsed=true]:data-[front=false]:*:opacity-0 data-[visible=false]:opacity-0 data-[visible=false]:shadow-none data-[visible=false]:pointer-events-none *:transition-opacity *:duration-400 *:ease-[ease] data-[state=closed]:animate-[toast-closed_200ms_var(--ease-out)] data-[state=closed]:data-[collapsed=true]:data-[front=false]:animate-[toast-collapsed-closed_200ms_var(--ease-out)] motion-safe:data-[state=open]:data-[pulsing=odd]:animate-[toast-pulse-a_300ms_var(--ease-out)] motion-safe:data-[state=open]:data-[pulsing=even]:animate-[toast-pulse-b_300ms_var(--ease-out)] data-[swipe=move]:transition-none transition-[transform,translate,min-height,max-height,opacity] duration-400 ease-[ease] data-[collapsed=false]:duration-200 data-[collapsed=false]:ease-out data-[collapsed=false]:*:duration-200 data-[collapsed=false]:*:ease-out motion-reduce:transition-opacity'
  },
  variants: {
    position: {
      'top-left': {
        viewport: 'left-4'
      },
      'top-center': {
        viewport: 'left-1/2 transform -translate-x-1/2'
      },
      'top-right': {
        viewport: 'right-4'
      },
      'bottom-left': {
        viewport: 'left-4'
      },
      'bottom-center': {
        viewport: 'left-1/2 transform -translate-x-1/2'
      },
      'bottom-right': {
        viewport: 'right-4'
      }
    },
    swipeDirection: {
      up: { base: 'data-[swipe=end]:animate-[toast-slide-up_200ms_var(--ease-out)]' },
      right: { base: 'data-[swipe=end]:animate-[toast-slide-right_200ms_var(--ease-out)]' },
      down: { base: 'data-[swipe=end]:animate-[toast-slide-down_200ms_var(--ease-out)]' },
      left: { base: 'data-[swipe=end]:animate-[toast-slide-left_200ms_var(--ease-out)]' }
    }
  },
  compoundVariants: [
    {
      position: [
        'top-left',
        'top-center',
        'top-right'
      ],
      class: {
        viewport: 'top-4',
        base: 'top-0 starting:transform-[translateY(-100%)]'
      }
    },
    {
      position: [
        'bottom-left',
        'bottom-center',
        'bottom-right'
      ],
      class: {
        viewport: 'bottom-4',
        base: 'bottom-0 starting:transform-[translateY(100%)]'
      }
    },
    {
      swipeDirection: [
        'left',
        'right'
      ],
      class: { base: 'data-[swipe=move]:translate-x-(--reka-toast-swipe-move-x) data-[swipe=end]:translate-x-(--reka-toast-swipe-end-x) data-[swipe=cancel]:translate-x-0' }
    },
    {
      swipeDirection: [
        'up',
        'down'
      ],
      class: { base: 'data-[swipe=move]:translate-y-(--reka-toast-swipe-move-y) data-[swipe=end]:translate-y-(--reka-toast-swipe-end-y) data-[swipe=cancel]:translate-y-0' }
    }
  ],
  defaultVariants: {
    position: 'top-right'
  }
})
