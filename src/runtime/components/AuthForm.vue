<!-- eslint-disable vue/block-tag-newline -->
<script lang="ts">
import type { VNode } from 'vue'
import type { AppConfig } from '@nuxt/schema'
import theme from '#build/b24ui/auth-form'
import type { ButtonProps } from './Button.vue'
import type { FormProps } from './Form.vue'
import type { FormFieldProps } from './FormField.vue'
import type { SeparatorProps } from './Separator.vue'
import type { InputProps } from './Input.vue'
import type { CheckboxProps } from './Checkbox.vue'
import type { SelectMenuProps } from './SelectMenu.vue'
import type { PinInputProps } from './PinInput.vue'
import type { IconProp } from '../types/icons'
import type { LinkPropsKeys } from './Link.vue'
import type { FormData, FormSchema, FormSubmitEvent, InferInput } from '../types/form'
import type { FormHTMLAttributes } from '../types/html'
import type { NonUnion } from '../types/utils'
import type { ComponentConfig } from '../types/tv'

type AuthForm = ComponentConfig<typeof theme, AppConfig, 'authForm'>

export type AuthFormCheckboxField = Omit<FormFieldProps, 'name'> & CheckboxProps & {
  name: string
  type: 'checkbox'
}

export type AuthFormSelectField = Omit<FormFieldProps, 'name'> & SelectMenuProps & {
  name: string
  type: 'select'
}

export type AuthFormOtpField = Omit<FormFieldProps, 'name'> & Omit<PinInputProps, 'type' | 'otp'> & {
  name: string
  type: 'otp'
  /**
   * @deprecated Bind props directly in the field object.
   * The optional props for the `otp` type.
   * `{ otp: true }`{lang="ts-type"}
   */
  otp?: boolean | PinInputProps
}

export type AuthFormInputFieldType = Required<InputProps>['type']

export type AuthFormInputField<T extends AuthFormInputFieldType & NonUnion<T> = 'text'> = Omit<FormFieldProps, 'name'> & Omit<InputProps, 'type'> & {
  name: string
  type: T
}

export type AuthFormField = AuthFormCheckboxField | AuthFormSelectField | AuthFormOtpField | AuthFormInputField<AuthFormInputFieldType>

export interface AuthFormProps<T extends FormSchema = FormSchema<object>, F extends AuthFormField = AuthFormField> extends /** @vue-ignore */ FormHTMLAttributes {
  /**
   * The element or component this component should render as.
   * @defaultValue 'div'
   */
  as?: any | { root?: any, title?: any }
  /**
   * The icon displayed above the title.
   * @IconComponent
   */
  icon?: IconProp
  title?: string
  description?: string
  fields?: F[]
  /**
   * Display a list of Button under the description.
   * `{ color: 'air-secondary-no-accent', block: true }`{lang="ts-type"}
   */
  providers?: ButtonProps[]
  /**
   * The text displayed in the separator.
   * @defaultValue t('authForm.separator')
   */
  separator?: string | SeparatorProps
  /**
   * Display a submit button at the bottom of the form.
   * `{ label: 'Continue', color: 'air-primary', block: true }`{lang="ts-type"}
   */
  submit?: Omit<ButtonProps, LinkPropsKeys>
  schema?: T
  validate?: FormProps<T>['validate']
  validateOn?: FormProps<T>['validateOn']
  validateOnInputDelay?: FormProps<T>['validateOnInputDelay']
  disabled?: FormProps<T>['disabled']
  loading?: ButtonProps['loading']
  loadingAuto?: FormProps<T>['loadingAuto']
  class?: any
  onSubmit?: FormProps<T>['onSubmit']
  b24ui?: AuthForm['slots']
}

export type AuthFormEmits<T extends object> = {
  submit: [payload: FormSubmitEvent<T>]
}

type DynamicFieldSlots<T, F, SlotProps = { field: F, state: T }> = Record<`${keyof T extends string ? keyof T : never}-field` | (string & {}), (props: SlotProps) => VNode[]>

type DynamicFormFieldSlots<T> = Record<`${keyof T extends string ? keyof T : never}-${'label' | 'description' | 'hint' | 'help' | 'error'}` | (string & {}), (props?: {}) => VNode[]>

export type AuthFormSlots<T extends object = object, F extends AuthFormField = AuthFormField> = {
  header?(props?: {}): VNode[]
  leading?(props: { b24ui: AuthForm['b24ui'] }): VNode[]
  title?(props?: {}): VNode[]
  description?(props?: {}): VNode[]
  providers?(props?: {}): VNode[]
  separator?(props?: {}): VNode[]
  validation?(props?: {}): VNode[]
  submit?(props: { loading: boolean }): VNode[]
  footer?(props?: {}): VNode[]
} & DynamicFieldSlots<T, F> & DynamicFormFieldSlots<T>

</script>

<script setup lang="ts" generic="T extends FormSchema, F extends AuthFormField">
import { reactive, shallowReactive, computed, useTemplateRef } from 'vue'
import { Primitive } from 'reka-ui'
import { useComponentProps, useComponentTheme, useThemeConfig } from '../composables/useComponentProps'
import { useLocale } from '../composables/useLocale'
import { omit, pick, resolveAs, safeIcon } from '../utils'
import { tv } from '../utils/tv'
import { useThemeIcons } from '../composables/useThemeIcons'
import B24Button from './Button.vue'
import B24Separator from './Separator.vue'
import B24Form from './Form.vue'
import B24FormField from './FormField.vue'
import B24Checkbox from './Checkbox.vue'
import B24SelectMenu from './SelectMenu.vue'
import B24Input from './Input.vue'
import B24PinInput from './PinInput.vue'

const icons = useThemeIcons()

defineOptions({ inheritAttrs: false })

// `separator` has no literal default: upstream's `'or'` is English in every
// locale, so the label comes from `authForm.separator` (§2 locales).
const _props = defineProps<AuthFormProps<T, F>>()

type FormStateType = InferInput<T>

type TypedAuthFormField = AuthFormField & {
  name: keyof FormStateType
  defaultValue?: FormStateType[keyof FormStateType]
}

const state = reactive<FormStateType>((_props.fields as TypedAuthFormField[] || []).reduce<FormStateType>((acc, field) => {
  if (field.name) {
    acc[field.name] = field.defaultValue
  }
  return acc
}, {} as FormStateType))

defineEmits<AuthFormEmits<FormData<T>>>()
const slots = defineSlots<AuthFormSlots<typeof state, F>>()

const props = useComponentProps<AuthFormProps<T, F>>('authForm', _props, theme)

const { t } = useLocale()
const componentTheme = useComponentTheme(() => theme)
const appConfig = useThemeConfig() as AuthForm['AppConfig']

// eslint-disable-next-line vue/no-dupe-keys
const as = computed(() => resolveAs(props.as, { root: 'div', title: 'div' }))

// eslint-disable-next-line vue/no-dupe-keys
const b24ui = computed(() => tv(componentTheme.value, appConfig.b24ui?.authForm)())

const formRef = useTemplateRef('formRef')
const passwordVisibility = reactive<Record<string, boolean>>(
  (_props.fields as TypedAuthFormField[] || []).reduce<Record<string, boolean>>((acc, field) => {
    if (field.type === 'password' && field.name) {
      acc[field.name as string] = false
    }
    return acc
  }, {})
)
const passwordRefs = shallowReactive<Record<string, { inputRef?: HTMLInputElement | null } | null>>({})

function pickFieldProps(field: F) {
  const fields = ['name', 'errorPattern', 'help', 'error', 'hint', 'size', 'required', 'eagerValidation', 'validateOnInputDelay'] as (keyof F)[]

  // Prevent binding `label` and `description` on Checkbox's FormField
  if (field.type === 'checkbox') {
    return pick(field, fields)
  }

  return pick(field, [...fields, 'label', 'description'])
}

function omitFieldProps(field: F) {
  const fields = ['errorPattern', 'help', 'error', 'hint', 'size', 'required', 'eagerValidation', 'validateOnInputDelay'] as (keyof F)[]

  // Prevent binding `type` on other fields than Input
  if (field.type === 'checkbox' || field.type === 'select' || field.type === 'otp') {
    // Prevent binding `label` and `description` on Checkbox's FormField
    if (field.type === 'checkbox') {
      return omit(field, [...fields, 'type'])
    }

    return omit(field, [...fields, 'type', 'label', 'description'])
  }

  return omit(field, [...fields, 'label', 'description'])
}

defineExpose({
  formRef,
  state
})
</script>

<template>
  <Primitive :as="as.root" :data-slot="($attrs['data-slot'] as string | undefined) ?? 'root'" :class="b24ui.root({ class: [props.b24ui?.root, props.class] })">
    <div v-if="(props.icon || !!slots.leading) || (props.title || !!slots.title) || (props.description || !!slots.description) || !!slots.header" data-slot="header" :class="b24ui.header({ class: props.b24ui?.header })">
      <slot name="header">
        <div v-if="props.icon || !!slots.leading" data-slot="leading" :class="b24ui.leading({ class: props.b24ui?.leading })">
          <slot name="leading" :b24ui="b24ui">
            <Component :is="safeIcon(props.icon)" v-if="safeIcon(props.icon)" data-slot="leadingIcon" :class="b24ui.leadingIcon({ class: props.b24ui?.leadingIcon })" />
          </slot>
        </div>

        <Primitive v-if="props.title || !!slots.title" :as="as.title" data-slot="title" :class="b24ui.title({ class: props.b24ui?.title })">
          <slot name="title">
            {{ props.title }}
          </slot>
        </Primitive>

        <div v-if="props.description || !!slots.description" data-slot="description" :class="b24ui.description({ class: props.b24ui?.description })">
          <slot name="description">
            {{ props.description }}
          </slot>
        </div>
      </slot>
    </div>

    <div data-slot="body" :class="b24ui.body({ class: props.b24ui?.body })">
      <div v-if="props.providers?.length || !!slots.providers" data-slot="providers" :class="b24ui.providers({ class: props.b24ui?.providers })">
        <slot name="providers">
          <B24Button
            v-for="(provider, index) in props.providers"
            :key="index"
            block
            v-bind="provider"
          />
        </slot>
      </div>

      <slot name="separator">
        <B24Separator
          v-if="props.providers?.length && props.fields?.length"
          v-bind="typeof props.separator === 'object' ? props.separator : { label: props.separator ?? t('authForm.separator') }"
          data-slot="separator"
          :class="b24ui.separator({ class: props.b24ui?.separator })"
        />
      </slot>

      <B24Form
        v-if="props.fields?.length"
        ref="formRef"
        :state="state"
        :schema="props.schema"
        :validate="props.validate"
        :validate-on="props.validateOn"
        :disabled="props.disabled"
        :loading-auto="props.loadingAuto"
        :class="b24ui.form({ class: props.b24ui?.form })"
        v-bind="$attrs"
        data-slot="form"
        @submit="props.onSubmit"
      >
        <B24FormField
          v-for="field in props.fields"
          :key="field.name"
          v-bind="pickFieldProps(field)"
        >
          <slot :name="`${field.name}-field`" v-bind="{ state, field }">
            <B24Checkbox
              v-if="field.type === 'checkbox'"
              v-model="state[field.name]"
              data-slot="checkbox"
              :class="b24ui.checkbox({ class: props.b24ui?.checkbox })"
              v-bind="(omitFieldProps(field))"
            />
            <B24SelectMenu
              v-else-if="field.type === 'select'"
              v-model="state[field.name]"
              data-slot="select"
              :class="b24ui.select({ class: props.b24ui?.select })"
              v-bind="(omitFieldProps(field) as AuthFormSelectField)"
            />
            <B24PinInput
              v-else-if="field.type === 'otp'"
              :id="field.name"
              v-model="state[field.name]"
              data-slot="otp"
              :class="b24ui.otp({ class: props.b24ui?.otp })"
              v-bind="(Object.assign({}, omitFieldProps(field), typeof (field as AuthFormOtpField).otp === 'object' ? (field as AuthFormOtpField).otp : {}) as any)"
              otp
            />
            <B24Input
              v-else-if="field.type === 'password'"
              :ref="(el: any) => { passwordRefs[field.name] = el }"
              v-model="state[field.name]"
              data-slot="password"
              :class="b24ui.password({ class: props.b24ui?.password })"
              v-bind="(omitFieldProps(field) as AuthFormInputField<'password'>)"
              :type="passwordVisibility[field.name] ? 'text' : 'password'"
            >
              <template #trailing>
                <B24Button
                  color="air-tertiary-no-accent"
                  size="sm"
                  :icon="passwordVisibility[field.name] ? icons.eyeOff : icons.eye"
                  :aria-label="passwordVisibility[field.name] ? t('authForm.hidePassword') : t('authForm.showPassword')"
                  :aria-pressed="!!passwordVisibility[field.name]"
                  :aria-controls="passwordRefs[field.name]?.inputRef?.id"
                  @click="passwordVisibility[field.name] = !passwordVisibility[field.name]"
                />
              </template>
            </B24Input>
            <B24Input
              v-else
              v-model="state[field.name]"
              data-slot="input"
              :class="b24ui.input({ class: props.b24ui?.input })"
              v-bind="(omitFieldProps(field) as AuthFormInputField)"
            />
          </slot>

          <template v-if="!!slots[`${field.name}-label`]" #label>
            <slot :name="`${field.name}-label`" />
          </template>
          <template v-if="!!slots[`${field.name}-description`]" #description>
            <slot :name="`${field.name}-description`" />
          </template>
          <template v-if="!!slots[`${field.name}-hint`]" #hint>
            <slot :name="`${field.name}-hint`" />
          </template>
          <template v-if="!!slots[`${field.name}-help`]" #help>
            <slot :name="`${field.name}-help`" />
          </template>
          <template v-if="!!slots[`${field.name}-error`]" #error>
            <slot :name="`${field.name}-error`" />
          </template>
        </B24FormField>

        <slot v-if="!!slots.validation" name="validation" />

        <slot name="submit" :loading="props.loading">
          <B24Button
            type="submit"
            :label="t('authForm.submit')"
            color="air-primary"
            block
            :loading="props.loading"
            :loading-auto="props.loadingAuto"
            v-bind="props.submit"
          />
        </slot>
      </B24Form>
    </div>

    <div v-if="!!slots.footer" data-slot="footer" :class="b24ui.footer({ class: props.b24ui?.footer })">
      <slot name="footer" />
    </div>
  </Primitive>
</template>
