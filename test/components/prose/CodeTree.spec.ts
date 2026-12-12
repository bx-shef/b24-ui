import { defineComponent, h } from 'vue'
import type { PropType } from 'vue'
import { describe, it, expect, vi, afterEach } from 'vitest'
import { axe } from 'vitest-axe'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import CodeTree from '../../../src/runtime/components/prose/CodeTree.vue'
import Pre from '../../../src/runtime/components/prose/Pre.vue'

const Wrapper = defineComponent({
  props: {
    files: { type: Array as PropType<string[]>, required: true },
    codeTreeProps: { type: Object, default: () => ({}) }
  },
  setup(props) {
    return () => h(CodeTree, props.codeTreeProps, {
      default: () => props.files.map(filename =>
        h(Pre, { filename }, () => `content of ${filename}`))
    })
  }
})

describe('CodeTree', () => {
  afterEach(() => {
    vi.restoreAllMocks()
  })

  it('does not warn about invoking the slot outside of the render function', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})

    await mountSuspended(Wrapper, {
      props: {
        files: ['app/app.vue', 'app/pages/index.vue'],
        codeTreeProps: { defaultValue: 'app/app.vue' }
      }
    })

    expect(warn.mock.calls.flat().join('\n')).not.toMatch(/invoked outside of the render function/)
  })

  it('does not warn about invoking the slot outside of the render function with `expandAll`', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})

    await mountSuspended(Wrapper, {
      props: {
        files: ['app/app.vue', 'app/pages/index.vue'],
        codeTreeProps: { expandAll: true }
      }
    })

    expect(warn.mock.calls.flat().join('\n')).not.toMatch(/invoked outside of the render function/)
  })

  it('renders slotted files as tree items and selects the default file', async () => {
    const wrapper = await mountSuspended(Wrapper, {
      props: {
        files: ['app/app.vue', 'app/pages/index.vue'],
        codeTreeProps: { defaultValue: 'app/pages/index.vue' }
      }
    })

    expect(wrapper.text()).toContain('app.vue')
    expect(wrapper.text()).toContain('index.vue')
    expect(wrapper.text()).toContain('content of app/pages/index.vue')
    expect(wrapper.text()).not.toContain('content of app/app.vue')
  })

  it('updates the tree when the slotted files change', async () => {
    const wrapper = await mountSuspended(Wrapper, {
      props: { files: ['app.vue'] }
    })

    expect(wrapper.text()).toContain('app.vue')
    expect(wrapper.text()).not.toContain('index.vue')

    await wrapper.setProps({ files: ['app.vue', 'index.vue'] })

    expect(wrapper.text()).toContain('index.vue')
  })

  it('expands nested directories by default when `expandAll` is set', async () => {
    const wrapper = await mountSuspended(Wrapper, {
      props: {
        files: ['app/app.vue', 'app/pages/index.vue'],
        codeTreeProps: { expandAll: true }
      }
    })

    expect(wrapper.find('ul[role="group"]').exists()).toBe(true)
    expect(wrapper.text()).toContain('index.vue')
  })

  it('re-expands all directories when the slotted files change with `expandAll`', async () => {
    const wrapper = await mountSuspended(Wrapper, {
      props: {
        files: ['app/app.vue', 'app/pages/index.vue'],
        codeTreeProps: { expandAll: true }
      }
    })

    expect(wrapper.findAll('ul[role="group"]')).toHaveLength(2)

    const folderButton = wrapper.findAll('button').find(btn => btn.text().trim() === 'app')
    await folderButton!.trigger('click')

    expect(wrapper.findAll('ul[role="group"]')).toHaveLength(0)

    await wrapper.setProps({ files: ['app/app.vue', 'app/pages/index.vue', 'server/api/hello.ts'] })

    expect(wrapper.findAll('ul[role="group"]')).toHaveLength(4)
  })

  it('keeps the selected file visible when `expandAll` is turned off', async () => {
    const wrapper = await mountSuspended(Wrapper, {
      props: {
        files: ['app/app.vue', 'app/pages/index.vue', 'server/api/hello.ts'],
        codeTreeProps: { expandAll: true, defaultValue: 'app/pages/index.vue' }
      }
    })

    expect(wrapper.findAll('ul[role="group"]')).toHaveLength(4)

    await wrapper.setProps({ codeTreeProps: { expandAll: false, defaultValue: 'app/pages/index.vue' } })

    expect(wrapper.findAll('ul[role="group"]')).toHaveLength(2)
    expect(wrapper.text()).toContain('index.vue')
  })

  it('expands all directories when `expandAll` is turned on', async () => {
    const wrapper = await mountSuspended(Wrapper, {
      props: {
        files: ['app/app.vue', 'app/pages/index.vue'],
        codeTreeProps: { expandAll: false }
      }
    })

    expect(wrapper.findAll('ul[role="group"]')).toHaveLength(0)

    await wrapper.setProps({ codeTreeProps: { expandAll: true } })

    expect(wrapper.findAll('ul[role="group"]')).toHaveLength(2)
  })

  it('keeps the previously selected file content when a directory is clicked', async () => {
    const wrapper = await mountSuspended(Wrapper, {
      props: {
        files: ['app/app.vue', 'app/pages/index.vue'],
        codeTreeProps: { defaultValue: 'app/app.vue' }
      }
    })

    expect(wrapper.text()).toContain('content of app/app.vue')

    const folderButton = wrapper.findAll('button').find(btn => btn.text().trim() === 'app')
    await folderButton!.trigger('click')

    expect(wrapper.text()).toContain('content of app/app.vue')
  })

  it('passes accessibility tests', async () => {
    const wrapper = await mountSuspended(Wrapper, {
      props: {
        files: ['app/app.vue', 'app/pages/index.vue'],
        codeTreeProps: { defaultValue: 'app/app.vue' }
      }
    })

    expect(await axe(wrapper.element)).toHaveNoViolations()
  })

  it('drops an `items` component that would compile a template', async () => {
    const wrapper = await mountSuspended(CodeTree, {
      props: {
        items: [{ label: 'app.vue', component: { template: '<b>{{ 7 * 191 }}</b>' } }],
        defaultValue: 'app.vue'
      }
    })

    expect(wrapper.text()).toContain('app.vue')
    expect(wrapper.html()).not.toContain('1337')
    expect(wrapper.html()).not.toContain('7 * 191')
  })

  it('keeps a file label without resolving a component name from Markdown', async () => {
    const wrapper = await mountSuspended(CodeTree, {
      props: {
        items: [{ label: 'app.vue', component: 'article' }],
        defaultValue: 'app.vue'
      }
    })

    expect(wrapper.text()).toContain('app.vue')
    expect(wrapper.find('article').exists()).toBe(false)
  })

  it('renders native code as text and clears stale content on a rejected selection', async () => {
    const wrapper = await mountSuspended(CodeTree, {
      props: {
        items: [
          { label: 'a.vue', component: h('pre', '<b>plain text</b>') },
          { label: 'b.vue', component: 'article' }
        ],
        modelValue: 'a.vue'
      }
    })

    expect(wrapper.get('pre').text()).toBe('<b>plain text</b>')
    await wrapper.setProps({ modelValue: 'b.vue' })
    expect(wrapper.text()).not.toContain('plain text')
  })

  it('renders an `items` component built by the application', async () => {
    const wrapper = await mountSuspended(CodeTree, {
      props: {
        items: [{ label: 'app.vue', component: h(Pre, { filename: 'app.vue' }, () => 'content of app.vue') }],
        defaultValue: 'app.vue'
      }
    })

    expect(wrapper.text()).toContain('content of app.vue')
  })

  it('renders the folder icon and the chevron', async () => {
    const wrapper = await mountSuspended(Wrapper, {
      props: {
        files: ['app/app.vue'],
        codeTreeProps: { defaultValue: 'app/app.vue' }
      }
    })

    // The folder: leading icon, label, trailing chevron
    const folder = wrapper.findAll('button').find(btn => btn.text().trim() === 'app')!
    expect(folder.element.children).toHaveLength(3)
  })
})
