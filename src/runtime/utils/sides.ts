import { computed, inject } from 'vue'
import { localeContextInjectionKey } from '../composables/useLocale'

/** Read the nearest App direction during setup, SSR and hydration. Without an explicit locale the DOM inherits its direction. */
export function useSideDirection() {
  const locale = inject(localeContextInjectionKey, undefined)
  return computed(() => locale?.value?.dir)
}

/** Resolve start and end to Air variant keys. Pass the locale direction only for physical edges, since flex and grid already mirror. */
export function resolveSide<T>(side: T, dir: 'ltr' | 'rtl' = 'ltr'): Exclude<T, 'start' | 'end'> | 'left' | 'right' {
  if (side === 'start') return dir === 'rtl' ? 'right' : 'left'
  if (side === 'end') return dir === 'rtl' ? 'left' : 'right'
  return side as Exclude<T, 'start' | 'end'>
}

type Corner = `${'top' | 'bottom'}-${'start' | 'end'}`

/** Map a logical corner to a physical edge for badges and toast gestures. Leave centered and physical positions untouched. */
export function resolveCorner<T>(position: T, dir: 'ltr' | 'rtl' = 'ltr'): Exclude<T, Corner> | `${'top' | 'bottom'}-${'left' | 'right'}` {
  switch (position) {
    case 'top-start': return dir === 'rtl' ? 'top-right' : 'top-left'
    case 'top-end': return dir === 'rtl' ? 'top-left' : 'top-right'
    case 'bottom-start': return dir === 'rtl' ? 'bottom-right' : 'bottom-left'
    case 'bottom-end': return dir === 'rtl' ? 'bottom-left' : 'bottom-right'
  }
  return position as Exclude<T, Corner>
}
