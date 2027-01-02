import { defineTheme } from '../utils/theme'
/**
 * ChatReasoning
 * An expandable panel that shows the AI's internal reasoning steps.
 * ---
 */

export default defineTheme({
  slots: {
    root: '',
    trigger: [
      'group',
      'w-full min-w-0',
      'flex items-center gap-1.5',
      'text-label',
      'text-sm',
      'disabled:cursor-default',
      'disabled:text-muted',
      'focus-visible:outline-[length:var(--b24ui-focus-width,2px)] focus-visible:outline-offset-2 focus-visible:outline-(--ui-color-design-outline-focused-stroke)',
      'transition-colors'
    ].join(' '),
    leading: 'relative size-5 shrink-0',
    leadingIcon: 'size-5 shrink-0',
    chevronIcon: 'size-4 shrink-0 group-data-[state=open]:rotate-180 transition-transform duration-200 motion-reduce:transition-none',
    // Keep the shimmer's resting color readable on the message surface.
    label: 'truncate motion-reduce:text-label motion-reduce:group-disabled:text-muted [--ui-color-design-plain-na-content-secondary:color-mix(in_srgb,var(--b24ui-typography-label-color)_90%,transparent)]',
    trailingIcon: 'size-4 shrink-0 group-data-[state=open]:rotate-180 transition-transform duration-200 motion-reduce:transition-none',
    content: 'motion-safe:data-[state=open]:animate-[collapsible-down_200ms_var(--ease-out)] motion-safe:data-[state=closed]:animate-[collapsible-up_200ms_var(--ease-out)] overflow-hidden',
    body: 'max-h-50 pt-2 overflow-y-auto scroll-shadow-y text-sm text-dimmed whitespace-pre-wrap'
  },
  variants: {
    chevron: {
      leading: {
        leadingIcon: 'group-hover:opacity-0'
      },
      trailing: { base: '' }
    },
    alone: {
      false: {
        leadingIcon: [
          'absolute inset-0 group-data-[state=open]:opacity-0',
          'transition-opacity duration-200'
        ].join(' '),
        chevronIcon: [
          'absolute inset-0 opacity-0 group-hover:opacity-100 group-data-[state=open]:opacity-100',
          'transition-[rotate,opacity] duration-200 motion-reduce:transition-none'
        ].join(' ')
      }
    }
  }
})
