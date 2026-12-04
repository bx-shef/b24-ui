import { describe, it, expect, vi } from 'vitest'
import { axe } from 'vitest-axe'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import { renderEach } from '../component-render'
import Editor from '../../src/runtime/components/Editor.vue'

describe('Editor', () => {
  const props = {}

  renderEach(Editor, [
    // Props
    ['with as', { props: { as: 'section' } }],
    ['with placeholder', { props: { placeholder: 'Write something...' } }],
    ['with class', { props: { class: 'min-h-80' } }],
    ['with b24ui', { props: { b24ui: { base: 'sm:px-14' } } }],
    // Slots
    ['with default slot', { props, slots: { default: () => 'Default slot' } }]
  ])

  it('passes accessibility tests', async () => {
    const wrapper = await mountSuspended(Editor, {
      props,
      attrs: { 'aria-label': 'Editor' }
    })

    expect(await axe(wrapper.element)).toHaveNoViolations()

    wrapper.unmount()
  })

  it('does not update the model when the document is unchanged', async () => {
    const wrapper = await mountSuspended(Editor, {
      props: {
        contentType: 'markdown',
        modelValue: '# Building Modern Interfaces with Bitrix24 UI',
        placeholder: 'Write something...'
      }
    })
    const editor = wrapper.vm.editor!

    editor.setEditable(false)

    expect(wrapper.emitted('update:modelValue')).toBeUndefined()

    wrapper.unmount()
  })
  // b24-ui#244: встроенный onCreate не заменяет переданный
  it('calls the passed onCreate once with the editor and keeps the placeholder', async () => {
    const created: unknown[] = []
    const wrapper = await mountSuspended(Editor, {
      props: {
        modelValue: '',
        placeholder: 'Write something...',
        onCreate: ({ editor }: { editor: unknown }) => created.push(editor)
      }
    })
    await vi.waitFor(() => expect(created).toHaveLength(1))

    expect(created).toHaveLength(1)
    expect(created[0]).toBe(wrapper.vm.editor)
    expect(wrapper.html()).toContain('Write something...')

    wrapper.unmount()
  })

  it('calls the passed onUpdate and still updates the model', async () => {
    const updates: unknown[] = []
    const wrapper = await mountSuspended(Editor, {
      props: {
        contentType: 'html',
        modelValue: '<p>a</p>',
        onUpdate: ({ editor }: { editor: unknown }) => updates.push(editor)
      }
    })
    const editor = wrapper.vm.editor!
    editor.commands.insertContent('b')

    expect(updates).toHaveLength(1)
    expect(updates[0]).toBe(editor)
    expect(wrapper.emitted('update:modelValue')).toHaveLength(1)

    wrapper.unmount()
  })
})
