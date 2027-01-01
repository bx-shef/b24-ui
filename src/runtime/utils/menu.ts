// Recursive templates bypass the SFC prop boundary. Keep only public positioning
// options and menu events, never arbitrary attributes supplied in item data.
const keys = new Set([
  'class', 'loop', 'spaceExtendsTypeahead', 'side', 'sideOffset', 'sideFlip',
  'align', 'alignOffset', 'alignFlip', 'fallbackAxisSideDirection', 'avoidCollisions',
  'collisionBoundary', 'collisionPadding', 'arrowPadding', 'hideShiftedArrow',
  'sticky', 'hideWhenDetached', 'positionStrategy', 'updatePositionStrategy',
  'disableUpdateOnLayoutShift', 'prioritizePosition', 'reference', 'memoDependencies',
  'onEscapeKeyDown', 'onPointerDownOutside', 'onFocusOutside', 'onInteractOutside',
  'onEntryFocus', 'onOpenAutoFocus', 'onCloseAutoFocus'
])

/** Keep supported Reka positioning and event props when rendering a nested menu. */
export function subMenuContent(content?: object) {
  return Object.fromEntries(Object.entries(content ?? {}).filter(([key]) => keys.has(key)))
}
