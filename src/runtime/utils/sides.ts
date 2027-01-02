// Air's older flex/grid variants already mirror with the document direction.
// Only physical positioning (overlays, corners, swipe gestures) needs an RTL swap.
export function resolveSide<T>(side: T, dir: 'ltr' | 'rtl' = 'ltr'): Exclude<T, 'start' | 'end'> | 'left' | 'right' {
  if (side === 'start') return dir === 'rtl' ? 'right' : 'left'
  if (side === 'end') return dir === 'rtl' ? 'left' : 'right'
  return side as Exclude<T, 'start' | 'end'>
}

type Corner = `${'top' | 'bottom'}-${'start' | 'end'}`

export function resolveCorner<T>(position: T, dir: 'ltr' | 'rtl'): Exclude<T, Corner> | `${'top' | 'bottom'}-${'left' | 'right'}` {
  switch (position) {
    case 'top-start': return dir === 'rtl' ? 'top-right' : 'top-left'
    case 'top-end': return dir === 'rtl' ? 'top-left' : 'top-right'
    case 'bottom-start': return dir === 'rtl' ? 'bottom-right' : 'bottom-left'
    case 'bottom-end': return dir === 'rtl' ? 'bottom-left' : 'bottom-right'
  }
  return position as Exclude<T, Corner>
}
