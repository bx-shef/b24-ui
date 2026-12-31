import { defineTheme } from '../utils/theme'

export default defineTheme({
  slots: {
    root: 'flex min-w-0 flex-1',
    body: 'grid min-w-0',
    search: 'w-full',
    presets: 'min-w-0 bg-(--ui-color-bg-content-secondary) p-4',
    fields: 'relative min-w-0',
    dropTarget: 'absolute inset-x-1 rounded-md border border-dashed border-(--ui-color-design-outline-focused-stroke) bg-(--ui-color-design-outline-focused-stroke)/10 pointer-events-none',
    row: 'relative px-6 pt-0.5 pb-3.5 min-w-0 hover:bg-(--ui-color-bg-content-secondary) [&>fieldset>legend]:sr-only',
    handle: 'absolute start-0 top-[22px] bottom-3.5 w-6 touch-none cursor-grab active:cursor-grabbing text-description',
    grip: 'mx-auto',
    heading: 'mb-1 flex items-center gap-1',
    label: 'min-w-0 flex-1 truncate text-xs text-description',
    tools: 'absolute end-0 top-[22px] bottom-3.5 flex w-6 items-center justify-center',
    hide: 'size-6! min-w-0! p-0!',
    catalog: 'flex min-w-0 flex-wrap items-center gap-1 px-6',
    actions: 'flex w-full flex-wrap justify-center gap-2',
    error: 'text-(--ui-color-accent-main-alert)'
  },
  variants: {
    narrow: {
      true: { body: 'gap-4', presets: 'rounded-(--ui-border-radius-md)' },
      false: {
        body: 'max-h-[min(710px,var(--reka-popover-content-available-height))] w-[min(780px,calc(100vw-2rem))] grid-rows-[minmax(0,1fr)_auto] overflow-hidden rounded-(--ui-border-radius-xl)',
        presets: 'row-span-2 overflow-y-auto overscroll-contain border-e border-(--ui-color-divider-default) ps-6',
        fields: 'overflow-x-hidden overflow-y-auto overscroll-contain pt-5 pb-2',
        actions: 'px-6 py-4'
      }
    },
    sidebar: { true: { body: 'grid-cols-[min(33%,256px)_minmax(0,1fr)]' } }
  }
})
