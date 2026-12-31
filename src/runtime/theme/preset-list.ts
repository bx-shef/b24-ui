import { defineTheme } from '../utils/theme'

export default defineTheme({
  slots: {
    root: 'flex h-full min-w-0 flex-col gap-1',
    error: 'wrap-anywhere',
    groupTitle: 'sr-only',
    row: 'flex min-w-0 items-center gap-0.5',
    dragHandle: 'size-4 shrink-0 cursor-grab text-muted',
    item: 'min-w-0 flex-1',
    label: 'truncate text-sm',
    pin: 'inline-flex shrink-0 items-center',
    pinIcon: 'size-4',
    itemActions: 'ms-auto flex shrink-0 items-center',
    editor: 'flex grow flex-col gap-2',
    editorActions: 'mt-auto flex flex-wrap gap-1 pt-2',
    actions: 'mt-auto flex flex-wrap items-center gap-1 pt-2',
    action: 'min-w-0 max-w-full',
    settings: 'ms-auto shrink-0',
    group: '',
    loading: '',
    empty: '',
    warning: '',
    itemBase: 'justify-start'
  },
  variants: {
    managing: {
      true: { item: 'basis-0', itemBase: 'px-0.5' },
      false: { itemBase: 'px-2' }
    },
    expanded: { true: { group: '-ms-4 -me-3' } },
    active: {
      true: { label: 'font-medium text-(--ui-color-accent-main-primary)' },
      false: { label: 'font-normal text-description' }
    },
    dragging: { true: { row: 'opacity-50' } },
    drop: {
      before: { row: 'border-t-2 border-(--ui-color-accent-main-primary)' },
      after: { row: 'border-b-2 border-(--ui-color-accent-main-primary)' }
    }
  }
})
