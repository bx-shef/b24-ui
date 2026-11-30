import { describe, it, expect, test } from 'vitest'
import { axe } from 'vitest-axe'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import * as z from 'zod'
import AuthForm from '../../src/runtime/components/AuthForm.vue'
import type { FormSchema, FormSubmitEvent } from '../../src/runtime/types/form'
import type { AuthFormProps } from '../../src/runtime/components/AuthForm.vue'
import { renderEach } from '../component-render'
import { expectEmitPayloadType } from '../utils/types'
import SignIcon from '@bitrix24/b24icons-vue/main/SignIcon'
import Bitrix24Icon from '@bitrix24/b24icons-vue/common-service/Bitrix24Icon'

describe('AuthForm', () => {
  const fields = [{
    name: 'email',
    label: 'Email',
    type: 'text' as const,
    error: 'Invalid email format'
  }, {
    name: 'password',
    label: 'Password',
    type: 'password' as const
  }] satisfies AuthFormProps['fields']

  const props = { fields }

  renderEach(AuthForm<FormSchema, typeof fields[number]>, [
    // Props
    ['with fields', { props }],
    ['with title', { props: { ...props, title: 'Title' } }],
    ['with description', { props: { ...props, description: 'Description' } }],
    ['with icon', { props: { ...props, icon: SignIcon } }],
    ['with providers', { props: { ...props, providers: [{ label: 'Bitrix24', icon: Bitrix24Icon }] } }],
    // the separator renders only between providers and fields (#454)
    ['with separator', { props: { ...props, providers: [{ label: 'Bitrix24' }], separator: 'Or by email' } }],
    ['with disabled', { props: { ...props, disabled: true } }],
    ['with loading', { props: { ...props, loading: true } }],
    ['with submit', { props: { ...props, submit: { label: 'Submit' } } }],
    ['with as', { props: { ...props, as: 'section' } }],
    ['with as object', { props: { ...props, title: 'Title', as: { root: 'section', title: 'h3' } } }],
    ['with class', { props: { ...props, class: 'max-w-sm' } }],
    ['with b24ui', { props: { ...props, title: 'Title', b24ui: { title: 'text-2xl' } } }],
    // Slots
    ['with header slot', { props, slots: { header: () => 'Header' } }],
    ['with leading slot', { props, slots: { leading: () => 'Leading' } }],
    ['with title slot', { props, slots: { title: () => 'Title slot' } }],
    ['with description slot', { props, slots: { description: () => 'Description slot' } }],
    ['with providers slot', { props, slots: { providers: () => 'Providers' } }],
    ['with validation slot', { props, slots: { validation: () => 'Validation' } }],
    ['with submit slot', { props, slots: { submit: () => 'Submit' } }],
    ['with footer slot', { props, slots: { footer: () => 'Footer' } }]
  ])

  it('toggles password fields visibility independently', async () => {
    const passwordFields = [{
      name: 'password',
      label: 'Password',
      type: 'password' as const
    }, {
      name: 'password_confirmation',
      label: 'Password confirmation',
      type: 'password' as const
    }] satisfies AuthFormProps['fields']

    const wrapper = await mountSuspended(AuthForm, {
      props: { fields: passwordFields }
    })

    const inputs = () => wrapper.findAll('input')
    const toggles = wrapper.findAll('button[aria-label="Show password"]')
    expect(toggles).toHaveLength(2)

    // `aria-controls` points to its own input, not a shared one
    expect(toggles[0]!.attributes('aria-controls')).toBe(inputs()[0]!.attributes('id'))
    expect(toggles[1]!.attributes('aria-controls')).toBe(inputs()[1]!.attributes('id'))
    expect(toggles[0]!.attributes('aria-controls')).not.toBe(toggles[1]!.attributes('aria-controls'))

    // Revealing the first field does not reveal the second
    await toggles[0]!.trigger('click')
    expect(inputs()[0]!.attributes('type')).toBe('text')
    expect(inputs()[1]!.attributes('type')).toBe('password')
  })

  it('shows the eye icons of the dictionary on the password toggle', async () => {
    const { default: dictionary } = await import('../../src/runtime/dictionary/icons')
    expect(dictionary.eye).toBe('i-bx24-outline-observer')
    expect(dictionary.eyeOff).toBe('i-bx24-outline-crossed-eye')

    const wrapper = await mountSuspended(AuthForm, { props: { fields: [{ name: 'password', label: 'Password', type: 'password' as const }] } })
    const toggle = wrapper.get('button[aria-pressed]')
    expect(toggle.attributes('aria-pressed')).toBe('false')
    expect(toggle.find('[data-slot="leadingIcon"]').exists()).toBe(true)
    // the submit button is the accent one, as upstream's `primary`
    expect(wrapper.get('button[type="submit"]').classes()).toContain('--style-filled')
  })

  // §2 «Icons pass `isUnsafeIcon`»: a string that is not an icon name never reaches `:is`.
  it('drops an icon that is not an icon name', async () => {
    const wrapper = await mountSuspended(AuthForm, { props: { fields, title: 'Title', icon: 'img src=x onerror=alert(1)' } })
    expect(wrapper.find('[data-slot="header"] [data-slot="leading"]').exists()).toBe(false)
    expect(wrapper.html()).not.toContain('onerror')
  })

  // Upstream hardcodes `'or'`; here the default label is the locale's `authForm.separator`.
  it('labels the separator from the locale', async () => {
    const { default: ru } = await import('../../src/runtime/locale/ru')
    expect(ru.messages.authForm.separator).toBe('или')

    const wrapper = await mountSuspended(AuthForm, { props: { fields, providers: [{ label: 'Bitrix24', icon: Bitrix24Icon }] } })
    expect(wrapper.get('[role="separator"]').text()).toBe('or')

    const custom = await mountSuspended(AuthForm, { props: { fields, providers: [{ label: 'Bitrix24' }], separator: 'Или по почте' } })
    expect(custom.get('[role="separator"]').text()).toBe('Или по почте')
  })

  it('passes accessibility tests', async () => {
    const wrapper = await mountSuspended(AuthForm, {
      props: {
        fields,
        title: 'Title',
        description: 'Description',
        icon: SignIcon,
        providers: [{ label: 'Bitrix24', icon: Bitrix24Icon }],
        separator: 'or',
        submit: { label: 'Submit' }
      }
    })

    expect(await axe(wrapper.element)).toHaveNoViolations()
  })

  test('should have the correct types', () => {
    const schema = z.object({
      email: z.string(),
      rememberMe: z.boolean().default(false)
    })

    // with a schema default
    expectEmitPayloadType('submit', () => AuthForm({
      schema,
      fields: [{ name: 'email', type: 'text' }, { name: 'rememberMe', type: 'checkbox' }]
    })).toEqualTypeOf<[FormSubmitEvent<{ email: string, rememberMe: boolean }>]>()
  })
})
