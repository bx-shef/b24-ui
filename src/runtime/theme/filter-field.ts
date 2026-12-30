export default {
  slots: {
    root: 'min-w-0 w-full grid gap-1',
    label: 'text-[12px] leading-4 text-(--ui-color-base-2) mb-1 wrap-anywhere',
    row: 'flex items-start gap-1.5 min-w-0',
    controls: 'flex flex-1 flex-wrap gap-2.5 items-center min-w-0 *:min-w-0 *:max-w-full',
    operator: 'basis-[150px] shrink-0',
    control: 'rounded-[8px]! px-2.5 text-[15px]',
    menu: 'size-9 rounded-lg shrink-0 self-start',
    option: 'min-w-0 min-h-9 mt-0 px-2.5 text-sm',
    popup: 'w-(--reka-select-trigger-width) max-h-[min(177px,var(--reka-select-content-available-height,100vh))] rounded-[18px]',
    viewport: 'w-full min-w-0',
    input: 'flex-1 basis-32',
    error: 'text-sm text-(--ui-color-accent-main-alert) wrap-anywhere'
  }
}
