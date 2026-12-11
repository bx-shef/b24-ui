import type { ComputedRef, InjectionKey } from 'vue'
import { computed, defineComponent, h, inject, provide } from 'vue'
import { FieldGroupReset } from '../composables/useFieldGroup'

const backdropKey: InjectionKey<ComputedRef<boolean>> = Symbol('bitrix24-ui.overlay-backdrop')
const clearBackdrop = { background: 'transparent', WebkitBackdropFilter: 'none', backdropFilter: 'none' }

/** Shares backdrop visibility with nested overlays across Teleport targets and resets the surrounding field group. */
export default defineComponent({
  name: 'OverlayScope',
  props: { backdrop: Boolean },
  setup(props, { slots }) {
    const ancestor = inject(backdropKey, undefined)
    // Vue ancestry survives Teleport, including a different target for the child.
    provide(backdropKey, computed(() => !!ancestor?.value || props.backdrop))

    return () => h(FieldGroupReset, null, () => slots.default?.({
      backdropStyle: ancestor?.value ? clearBackdrop : undefined
    }))
  }
})
