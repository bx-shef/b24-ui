import { defineTheme } from '../utils/theme'

export default defineTheme({
  slots: {
    root: [
      'style-blurred-bg-input',
      'ring ring-inset ring-(--ui-color-design-outline-stroke)',
      'flex flex-1 basis-32 flex-wrap items-center min-w-0 min-h-[38px] rounded-[8px] p-[3px] gap-1',
      'focus-within:ring-1 focus-within:ring-(--ui-color-accent-main-primary)'
    ].join(' '),
    trigger: 'flex-1 min-w-8 h-[30px] justify-end text-description hover:bg-transparent focus:bg-transparent active:bg-transparent',
    body: 'flex min-h-12 flex-1 flex-col gap-2',
    finder: 'w-[min(691px,calc(100vw-2rem))] h-[278px]',
    staff: 'w-[min(476px,calc(100vw-2rem))] h-[300px]',
    product: 'w-[min(476px,calc(100vw-2rem))] h-[200px]',
    empty: 'col-span-full flex flex-col text-center gap-1 py-3 text-sm',
    actions: 'flex flex-wrap gap-2 min-w-0 items-center justify-end shrink-0',
    tabs: 'flex gap-1 items-center flex-wrap',
    columns: 'grid-cols-[repeat(auto-fit,minmax(min(100%,max(50%,190px)),1fr))]',
    panel: '@container max-h-(--reka-popover-content-available-height) overflow-auto p-3 flex flex-col gap-2',
    results: 'min-h-12 min-w-0 flex-1 overflow-auto grid content-start auto-rows-max',
    row: 'flex gap-1 items-center min-w-0 rounded-lg',
    line: 'justify-start gap-2 px-0 font-normal',
    item: 'min-w-0 flex-1 justify-start rounded-lg px-2.5 h-12',
    chip: 'max-w-full min-w-0 h-[30px] rounded-md'
  }
})
