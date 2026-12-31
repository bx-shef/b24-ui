import { defineTheme } from '../utils/theme'
/**
 * AuthForm
 * A sign-in / sign-up form: header, provider buttons, separator, fields and a submit button.
 * ---
 * Ported from nuxt/ui v4 `src/runtime/theme/auth-form.ts`: same slots and spacing.
 * Colors and sizes are air tokens instead of `theme.colors`: the title takes
 * the card-title size and weight (`--ui-font-size-2xl`, semi-bold, as `Card`),
 * the description the card-description size, the footer the legend color.
 */
export default defineTheme({
  slots: {
    root: 'w-full space-y-6',
    header: 'flex flex-col text-center',
    leading: 'mb-2',
    leadingIcon: 'size-8 shrink-0 inline-block text-(--ui-color-design-plain-content-icon)',
    title: 'b24ui-heading text-(length:--ui-font-size-2xl)/[normal] text-pretty font-[number:var(--b24ui-font-weight-heading,var(--ui-font-weight-semi-bold))] text-label',
    description: 'mt-1 text-(length:--ui-font-size-lg)/[normal] text-pretty text-description',
    body: 'gap-y-6 flex flex-col',
    providers: 'space-y-3',
    checkbox: '',
    select: 'w-full',
    password: 'w-full',
    otp: 'w-full',
    input: 'w-full',
    separator: '',
    form: 'space-y-5',
    footer: 'text-(length:--ui-font-size-sm) text-center text-legend mt-2'
  }
})
