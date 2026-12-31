<script lang="ts">
import type { Ref, VNode } from 'vue'
import type { AppConfig } from '@nuxt/schema'
import theme from '#build/b24ui/form-field'
import type { ComponentConfig } from '../types/tv'

type FormField = ComponentConfig<typeof theme, AppConfig, 'formField'>

export interface FormFieldProps {
  /**
   * The element or component this component should render as.
   * @defaultValue 'div'
   */
  as?: any
  /** The name of the FormField. Also used to match form errors. */
  name?: string
  /** A regular expression to match form error names. Useful for components with array values such as InputTags, where errors include array indices in their name (e.g. `tags.0`). */
  errorPattern?: RegExp
  label?: string
  description?: string
  help?: string
  error?: boolean | string
  hint?: string
  /**
   * @defaultValue 'md'
   */
  size?: FormField['variants']['size']
  /**
   * @defaultValue false
   */
  required?: boolean
  /** When `true`, the form control is disabled and the label, description, hint, help and error are dimmed. Also exposed on the default slot. */
  disabled?: boolean
  /** If true, validation on input will be active immediately instead of waiting for a blur event. */
  eagerValidation?: boolean
  /**
   * Delay in milliseconds before validating the form on input events.
   * @defaultValue `300`
   */
  validateOnInputDelay?: number
  /**
   * The orientation of the form field.
   * @defaultValue 'vertical'
   */
  orientation?: FormField['variants']['orientation']
  class?: any
  b24ui?: FormField['slots']
}

export interface FormFieldSlots {
  label?(props: { label: string | undefined }): VNode[]
  hint?(props: { hint: string | undefined }): VNode[]
  description?(props: { description: string | undefined }): VNode[]
  help?(props: { help: string | undefined }): VNode[]
  error?(props: { error: string | true | undefined }): VNode[]
  default?(props: { error: string | true | undefined, disabled: boolean | undefined }): VNode[]
}
</script>

<script setup lang="ts">
import { computed, ref, inject, provide, useId, watch, onBeforeUnmount, toRaw } from 'vue'
import { Primitive, Label } from 'reka-ui'
import { useComponentProps, useComponentTheme, useThemeConfig } from '../composables/useComponentProps'
import { formFieldInjectionKey, inputIdInjectionKey, formErrorsInjectionKey, formInputsInjectionKey, formOptionsInjectionKey } from '../composables/useFormField'
import { tv } from '../utils/tv'
import type { FormError, FormFieldInjectedOptions } from '../types/form'
import { useThemeIcons } from '../composables/useThemeIcons'

const icons = useThemeIcons()

const _props = withDefaults(defineProps<FormFieldProps>(), {
  error: undefined,
  orientation: 'vertical'
})
const slots = defineSlots<FormFieldSlots>()

const props = useComponentProps('formField', _props, theme)

const componentTheme = useComponentTheme(() => theme)
const appConfig = useThemeConfig() as FormField['AppConfig']

// eslint-disable-next-line vue/no-dupe-keys
const b24ui = computed(() => tv(componentTheme.value, appConfig.b24ui?.formField)({
  size: props.size,
  required: props.required,
  disabled: props.disabled,
  orientation: props.orientation,
  useDescription: Boolean(props.description) || !!slots.description
}))

const formErrors = inject<Ref<FormError[]> | null>(formErrorsInjectionKey, null)

const formOptions = inject(formOptionsInjectionKey, undefined)

// Matches what built-in controls resolve through `useFormField`, so custom controls bound to the slot stay in sync.
// Only `props.disabled` drives the dimmed styles, so the form's submit `loading` state doesn't make fields flicker.
const controlDisabled = computed(() => props.disabled || formOptions?.value.disabled || undefined)

// eslint-disable-next-line vue/no-dupe-keys
const error = computed(() => props.error || formErrors?.value?.find(error => error.name === props.name || (props.errorPattern && error.name?.match(props.errorPattern)))?.message)

const id = ref(useId())
// Copies id's initial value to bind aria-attributes such as aria-describedby.
// This is required for the RadioGroup component which unsets the id value.
const ariaId = id.value

// The template drew its blocks from prop-or-slot while `aria-describedby` was
// built from the props alone, so the two disagreed in both directions (#497):
// a slot with no prop rendered a block nobody was told about, and a prop whose
// block never drew — `hint` without a label, `help` behind a rendered error —
// left the attribute naming an id that was not in the document. Both now come
// from these, and the template binds them, so they cannot drift apart again.
const hasLabel = computed(() => !!props.label || !!slots.label)
const hasError = computed(() => props.error !== false && ((typeof error.value === 'string' && error.value) || !!slots.error))

// Ordered as the props-derived list was, so an existing `aria-describedby`
// keeps its reading order.
const describedBy = computed(() => {
  const ids: string[] = []

  if (hasError.value) ids.push(`${ariaId}-error`)
  // The hint lives in the label row, which is only drawn when there is a label.
  if (hasLabel.value && (props.hint || !!slots.hint)) ids.push(`${ariaId}-hint`)
  if (props.description || !!slots.description) ids.push(`${ariaId}-description`)
  // `help` is the `v-else-if` of the error branch.
  if (!hasError.value && (props.help || !!slots.help)) ids.push(`${ariaId}-help`)

  return ids
})

const formInputs = inject(formInputsInjectionKey, undefined)
let registeredName: string | undefined
let formInput: { id?: string, pattern?: RegExp } | undefined

function unregisterFormInput() {
  if (formInputs && registeredName && toRaw(formInputs.value[registeredName]) === formInput) {
    // eslint-disable-next-line @typescript-eslint/no-dynamic-delete
    delete formInputs.value[registeredName]
  }
}

function registerFormInput() {
  if (registeredName !== props.name) unregisterFormInput()
  registeredName = props.name

  if (formInputs && props.name) {
    formInput = { id: id.value, pattern: props.errorPattern }
    formInputs.value[props.name] = formInput
  }
}

watch([id, () => props.name, () => props.errorPattern], registerFormInput, { immediate: true })

// Another mounted field can take over the registration when its namesake leaves.
watch(() => props.name && formInputs?.value[props.name], (input) => {
  if (!input) registerFormInput()
})

onBeforeUnmount(unregisterFormInput)

provide(inputIdInjectionKey, id)

provide(formFieldInjectionKey, computed(() => ({
  error: error.value,
  name: props.name,
  size: props.size,
  disabled: props.disabled,
  eagerValidation: props.eagerValidation,
  validateOnInputDelay: props.validateOnInputDelay,
  errorPattern: props.errorPattern,
  hint: props.hint,
  description: props.description,
  help: props.help,
  describedBy: describedBy.value,
  ariaId,
  labelId: (props.label || !!slots.label) ? `${ariaId}-label` : undefined
}) as FormFieldInjectedOptions<FormFieldProps>))
</script>

<template>
  <Primitive :as="props.as" :data-orientation="props.orientation" data-slot="root" :class="b24ui.root({ class: [props.b24ui?.root, props.class] })">
    <div data-slot="wrapper" :class="b24ui.wrapper({ class: props.b24ui?.wrapper })">
      <div v-if="hasLabel" data-slot="root" :class="b24ui.labelWrapper({ class: props.b24ui?.labelWrapper })">
        <Label :id="`${ariaId}-label`" :for="id" data-slot="label" :class="b24ui.label({ class: props.b24ui?.label })">
          <slot name="label" :label="props.label">
            {{ props.label }}
          </slot>
        </Label>
        <span v-if="props.hint || !!slots.hint" :id="`${ariaId}-hint`" data-slot="hint" :class="b24ui.hint({ class: props.b24ui?.hint })">
          <slot name="hint" :hint="props.hint">
            {{ props.hint }}
          </slot>
        </span>
      </div>

      <p v-if="props.description || !!slots.description" :id="`${ariaId}-description`" data-slot="description" :class="b24ui.description({ class: props.b24ui?.description })">
        <slot name="description" :description="props.description">
          {{ props.description }}
        </slot>
      </p>
    </div>

    <div data-slot="container" :class="[(props.label || !!slots.label || props.description || !!slots.description) && b24ui.container({ class: props.b24ui?.container })]">
      <slot :error="error" :disabled="controlDisabled" />

      <div v-if="hasError" :id="`${ariaId}-error`" data-slot="error" :class="b24ui.error({ class: props.b24ui?.error })">
        <slot name="error" :error="error">
          <div data-slot="errorWrapper" :class="b24ui.errorWrapper({ class: props.b24ui?.errorWrapper })">
            <Component :is="icons.warning" data-slot="errorIcon" :class="b24ui.errorIcon()" />
            <div>{{ error }}</div>
          </div>
        </slot>
      </div>
      <div v-else-if="props.help || !!slots.help" :id="`${ariaId}-help`" data-slot="help" :class="b24ui.help({ class: props.b24ui?.help })">
        <slot name="help" :help="props.help">
          {{ props.help }}
        </slot>
      </div>
    </div>
  </Primitive>
</template>
