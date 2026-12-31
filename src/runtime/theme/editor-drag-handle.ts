import { defineTheme } from '../utils/theme'
/**
 * EditorDragHandle
 * A draggable handle component for reordering and selecting editor blocks.
 * ---
 */
export default defineTheme({
  slots: {
    root: 'hidden sm:flex items-center justify-center transition-all duration-200 ease-out',
    handle: 'cursor-grab px-1'
  }
})
