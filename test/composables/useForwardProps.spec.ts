import { describe, it, expect, vi } from 'vitest'
import { defineComponent, h, reactive } from 'vue'
import { mount } from '@vue/test-utils'
import { useForwardProps } from '../../src/runtime/composables/useForwardProps'

describe('useForwardProps', () => {
  it('forwards only the listed keys that are not undefined', () => {
    const props = reactive<Record<string, any>>({ open: false, modal: undefined, class: 'x' })

    expect(useForwardProps(props, ['open', 'modal']).value).toEqual({ open: false })
  })

  it('tracks changes to the listed keys', () => {
    const props = reactive<Record<string, any>>({ open: false, modal: undefined })
    const forwarded = useForwardProps(props, ['open', 'modal'])

    expect(forwarded.value).toEqual({ open: false })

    props.open = true
    props.modal = true

    expect(forwarded.value).toEqual({ open: true, modal: true })
  })

  // reka-ui's `useEmitAsProps` reads `emits` from the current component instance,
  // so these cases run `useForwardProps` inside a real component's `setup`.
  describe('with emits', () => {
    function setupWith(build: (props: Record<string, any>, emit: (event: string, ...args: any[]) => void) => any, initial: Record<string, any>) {
      let forwarded: any
      const Comp = defineComponent({
        props: { open: { type: Boolean, default: undefined }, modal: { type: Boolean, default: undefined } },
        emits: ['update:open', 'close'],
        setup(props, { emit }) {
          forwarded = build(props, emit as any)
          return () => h('div')
        }
      })
      const onUpdateOpen = vi.fn()
      const onClose = vi.fn()
      mount(Comp, { props: { ...initial, 'onUpdate:open': onUpdateOpen, 'onClose': onClose } })
      return { forwarded, onUpdateOpen, onClose }
    }

    it('merges the emit handlers as `onXxx` props next to the forwarded keys', () => {
      const { forwarded } = setupWith((props, emit) => useForwardProps(props, ['open', 'modal'], emit), { open: true })

      expect(forwarded.value.open).toBe(true)
      expect('modal' in forwarded.value).toBe(false)
      expect(typeof forwarded.value['onUpdate:open']).toBe('function')
      expect(typeof forwarded.value.onClose).toBe('function')
    })

    it('a handler calls the component emit with the event name and arguments', () => {
      const { forwarded, onUpdateOpen, onClose } = setupWith((props, emit) => useForwardProps(props, ['open'], emit), { open: false })

      forwarded.value['onUpdate:open'](true)
      forwarded.value.onClose('x')

      expect(onUpdateOpen).toHaveBeenCalledWith(true)
      expect(onClose).toHaveBeenCalledWith('x')
    })

    it('without keys: every defined prop plus the handlers', () => {
      const { forwarded, onUpdateOpen } = setupWith((props, emit) => useForwardProps(props, emit), { open: false })

      expect(forwarded.value.open).toBe(false)
      expect('modal' in forwarded.value).toBe(false)
      forwarded.value['onUpdate:open'](true)
      expect(onUpdateOpen).toHaveBeenCalledWith(true)
    })

    it('does not add handlers when emits is omitted', () => {
      const { forwarded } = setupWith(props => useForwardProps(props, ['open']), { open: false })

      expect(Object.keys(forwarded.value)).toEqual(['open'])
    })
  })
})
