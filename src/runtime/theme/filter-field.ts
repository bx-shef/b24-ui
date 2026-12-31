import { defineTheme } from '../utils/theme'

export default defineTheme({
  slots: {
    root: 'min-w-0 w-full grid gap-1',
    label: 'text-[12px] leading-4 text-(--ui-color-base-2) mb-1 wrap-anywhere',
    row: 'flex items-start gap-1.5 min-w-0',
    controls: 'flex flex-1 flex-wrap gap-2.5 items-center min-w-0 *:min-w-0 *:max-w-full',
    periodRow: 'grid grid-cols-1 w-full min-w-0 gap-2.5',
    pair: 'grid-cols-2',
    parameter: 'min-w-0 w-full',
    spinner: 'min-w-0 rounded-[8px]! px-2.5 text-[15px] appearance-auto [&::-webkit-inner-spin-button]:opacity-100',
    operator: 'basis-[150px] shrink-0',
    control: 'rounded-[8px]! px-2.5 text-[15px]',
    menu: 'size-9 rounded-lg shrink-0 self-start',
    option: 'min-w-0 min-h-9 mt-0 px-2.5 text-sm',
    popup: 'w-(--reka-select-trigger-width) max-h-[min(177px,var(--reka-select-content-available-height,100vh))] rounded-[18px]',
    viewport: 'w-full min-w-0',
    input: 'flex-1 basis-32',
    chip: 'inline-flex min-w-0 items-center gap-2 rounded-md bg-(--ui-color-design-selection-bg) px-2 py-1 text-(--ui-color-accent-main-primary)',
    error: 'text-sm text-(--ui-color-accent-main-alert) wrap-anywhere'
  }
})
