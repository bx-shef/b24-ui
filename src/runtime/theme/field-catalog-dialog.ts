import { defineTheme } from '../utils/theme'

export default defineTheme({
  slots: {
    root: 'flex min-h-0 flex-col wrap-anywhere',
    toolbar: 'flex shrink-0 flex-wrap items-center gap-2 pt-1 pb-3 min-[700px]:pb-6',
    search: 'w-full min-w-0 sm:w-52',
    clear: 'pointer-events-auto',
    searchIcon: 'size-4 text-description',
    groups: '-mb-2 flex max-h-[20dvh] min-w-0 max-w-full flex-wrap gap-3 overflow-y-auto p-2 sm:ms-auto max-sm:gap-2',
    group: 'max-w-full min-w-0 rounded-md min-[700px]:h-10 min-[700px]:text-sm aria-pressed:border-(--ui-color-accent-main-primary)',
    check: 'absolute -top-1.5 -end-1.5 grid size-3.5 place-items-center rounded-full bg-(--ui-color-accent-main-primary) text-(--ui-color-base-white-fixed)',
    checkIcon: 'size-3',
    list: 'min-h-0 space-y-7 overflow-y-auto overscroll-contain pb-4 scrollbar-thin',
    empty: 'flex min-h-48 flex-col items-center justify-center gap-2 py-5 text-center',
    emptyIcon: 'mb-2 h-20 w-28 text-(--ui-color-accent-main-primary)',
    emptyTitle: 'text-[22px] leading-7',
    emptyDescription: 'text-sm text-description',
    orderItem: 'flex items-center gap-1',
    orderLabel: 'me-auto truncate text-sm',
    sectionTitle: 'mb-3 border-b border-(--ui-color-divider-default) pb-2 text-[17px] leading-[22px] font-normal min-[700px]:mb-5',
    fields: 'grid grid-cols-1 gap-x-[5px] gap-y-1.5 p-px sm:grid-flow-col sm:grid-cols-(--catalog-cols) sm:grid-rows-(--catalog-rows) min-[700px]:grid-cols-(--wide-cols) min-[700px]:grid-rows-(--wide-rows)',
    field: 'flex min-w-0 items-center',
    checkbox: 'min-w-0 flex-1 rounded-md p-1.5 has-enabled:cursor-pointer',
    label: 'flex min-w-0 items-center gap-1',
    fieldTitle: 'truncate',
    lock: 'ms-auto size-4 shrink-0 text-description',
    footer: 'flex w-full min-w-0 flex-wrap items-center justify-end gap-2 border-t border-(--ui-color-divider-default) pt-2 min-[700px]:pt-3.5 max-sm:gap-1',
    controls: 'me-auto min-w-0 p-1.5',
    actions: 'order-last flex flex-wrap justify-center gap-2 max-[699px]:w-full min-[700px]:order-none min-[700px]:col-start-2',
    reset: 'justify-self-end',
    loading: '',
    error: '',
    section: '',
    order: '',
    checkboxDescription: '',
    content: '',
    header: 'sm:ps-[34px] sm:pe-4 pt-3 pb-2 min-[700px]:min-h-[51px]',
    title: 'font-medium',
    body: 'flex min-h-0 flex-col overflow-hidden sm:px-[30px]',
    modalFooter: 'shrink-0 py-2 sm:pt-0 sm:pb-1.5 sm:px-[30px] max-[700px]:flex-row! max-[700px]:items-center!',
    searchBase: 'h-10 text-sm',
    checkboxBase: 'size-[13px] rounded-[2px] ring-(--ui-color-base-4)',
    checkboxIndicator: 'rounded-[2px] ring-0',
    checkboxContainer: 'h-[18px]',
    checkboxWrapper: 'min-w-0 wrap-anywhere text-sm leading-[18px]',
    checkboxLabel: 'min-[700px]:truncate'
  },
  variants: {
    compact: {
      true: { content: 'max-w-[34rem]' },
      false: { content: 'max-w-[50rem]', footer: 'min-[700px]:grid min-[700px]:grid-cols-[1fr_auto_1fr]' }
    },
    selected: { true: { checkbox: 'bg-(--ui-color-design-selection-bg)' } },
    required: { true: { checkboxDescription: 'sr-only' } }
  }
})
