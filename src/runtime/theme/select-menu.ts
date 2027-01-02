/**
 * SelectMenu
 * An advanced searchable select element.
 * ---
 */
import { defuFn } from 'defu'
import select from './select'

export default () => {
  return defuFn({
    slots: {
      empty: [
        'min-h-(--popup-window-delimiter-section-height)',
        'mt-(--menu-item-block-stack-space)',
        'py-2',
        'select-none outline-none whitespace-nowrap',
        'text-center',
        'text-(length:--popup-window-delimiter-font-size)/(--ui-font-line-height-lg)',
        'text-legend',
        'font-(--ui-font-weight-normal)'
      ].join(' '),
      filter: '',
      input: '[&:not(:has(>[data-slot=leading]))>input]:ps-[max(0px,calc(var(--ui-control-px,0.75rem)_-_--spacing(1)))] mx-1 mt-1 min-w-0 shrink-0 self-stretch rounded-(--ui-border-radius-sm) bg-(--ui-color-design-tinted-na-bg) has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-(--ui-color-design-outline-focused-stroke)',
      focusScope: 'flex flex-col min-h-0 flex-1 focus:outline-none',
      viewport: [
        'relative',
        'scroll-py-1',
        // 240px list, never narrower than the field (#783)
        'w-60 min-w-(--reka-combobox-trigger-width) flex-1',
        'overflow-x-hidden overflow-y-auto scrollbar-thin'
      ].join(' '),
      content: (content: string) => [
        content,
        'flex flex-col',
        // single height cap on content (focusScope+viewport scroll via flex-1); 100vh fallback keeps it valid if reka doesn't set the var
        'max-h-[min(var(--max-height-popup-list),var(--reka-combobox-content-available-height,100vh))]',
        'origin-(--reka-combobox-content-transform-origin)'
      ],
      trailingClear: 'p-0'
    },
    variants: {
      size: {
        xss: { empty: 'py-[var(--ui-control-py-xss,--spacing(2))] text-[length:var(--ui-control-text-xss,var(--popup-window-delimiter-font-size))]/(--ui-font-line-height-lg)' },
        xs: { empty: 'py-[var(--ui-control-py-xs,--spacing(2))] text-[length:var(--ui-control-text-xs,var(--popup-window-delimiter-font-size))]/(--ui-font-line-height-lg)' },
        sm: { empty: 'py-[var(--ui-control-py-sm,--spacing(2))] text-[length:var(--ui-control-text-sm,var(--popup-window-delimiter-font-size))]/(--ui-font-line-height-lg)' },
        md: { empty: 'py-[var(--ui-control-py-md,--spacing(2))] text-[length:var(--ui-control-text-md,var(--popup-window-delimiter-font-size))]/(--ui-font-line-height-lg)' },
        lg: { empty: 'py-[var(--ui-control-py-lg,--spacing(2))] text-[length:var(--ui-control-text-lg,var(--popup-window-delimiter-font-size))]/(--ui-font-line-height-lg)' },
        xl: { empty: 'py-[var(--ui-control-py-xl,--spacing(2))] text-[length:var(--ui-control-text-xl,var(--popup-window-delimiter-font-size))]/(--ui-font-line-height-lg)' }
      },
      virtualize: {
        true: {
          viewport: 'py-1 isolate',
          empty: '-my-1'
        },
        false: {
          viewport: ''
        }
      },
      addNew: {
        true: {
          group: '',
          item: [
            'text-legend',
            'data-highlighted:not-data-disabled:text-label',
            'data-[state=checked]:text-label'
          ].join(' '),
          itemLabel: 'flex flex-row flex-nowrap items-center justify-start gap-2',
          itemLeadingIcon: [
            'size-[20px] rounded-full',
            'text-(--ui-color-base-white-fixed)',
            'bg-(--ui-color-design-selection-content-icon-secondary)',
            'group-data-highlighted:not-data-disabled:text-(--ui-color-base-white-fixed)',
            'group-data-highlighted:not-data-disabled:bg-(--ui-color-design-selection-content-icon)',
            'group-data-[state=checked]:text-(--ui-color-base-white-fixed)',
            'group-data-[state=checked]:bg-(--ui-color-design-selection-content-icon)'
          ].join(' ')
        }
      }
    },
    compoundVariants: (prev: Record<string, any>[]) => prev.map(item => ({
      ...item,
      class: typeof item.class === 'string' ? replaceFocus(item.class) : item.class
    }))
  }, select())
}

function replaceFocus(str: string): string {
  return str
    .replace(/focus:/g, 'focus-visible:')
}
