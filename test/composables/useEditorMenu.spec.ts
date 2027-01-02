import { computed, nextTick, reactive } from 'vue'
import { beforeEach, describe, expect, it, vi, expectTypeOf } from 'vitest'
import type { SuggestionOptions } from '@tiptap/suggestion'
import { PluginKey } from '@tiptap/pm/state'
import { editorMenuOrigin } from '../../src/runtime/utils/editor'
import { useEditorMenu } from '../../src/runtime/composables/useEditorMenu'
import type { EditorMenuOptions } from '../../src/runtime/composables/useEditorMenu'
import type { EditorSuggestionMenuProps } from '../../src/runtime/components/EditorSuggestionMenu.vue'
import type { EditorMentionMenuProps } from '../../src/runtime/components/EditorMentionMenu.vue'
import type { EditorEmojiMenuProps } from '../../src/runtime/components/EditorEmojiMenu.vue'

const { suggestionMock } = vi.hoisted(() => ({
  suggestionMock: vi.fn((config: any) => config)
}))

vi.mock('@tiptap/suggestion', () => ({
  default: suggestionMock
}))

function createEditor() {
  const dom = document.createElement('div')
  const parent = document.createElement('div')
  parent.appendChild(dom)

  return {
    isDestroyed: false,
    view: {
      dom,
      state: {
        tr: {
          setMeta: vi.fn(() => ({}))
        }
      },
      dispatch: vi.fn()
    }
  } as any
}

function createOptions(overrides: Partial<EditorMenuOptions<{ label: string }>> = {}): EditorMenuOptions<{ label: string }> {
  return {
    editor: createEditor(),
    char: ':',
    pluginKey: 'suggestion-menu',
    items: [{ label: 'Alpha' }, { label: 'Beta' }],
    onSelect: vi.fn(),
    renderItem: vi.fn(() => []),
    b24ui: computed(() => ({
      content: () => '',
      viewport: () => '',
      group: () => '',
      label: () => '',
      separator: () => '',
      item: () => '',
      itemLeadingIcon: () => '',
      itemWrapper: () => '',
      itemLabel: () => '',
      itemDescription: () => ''
    })),
    ...overrides
  }
}

function getSuggestionConfig() {
  if (suggestionMock.mock.calls.length !== 1) {
    throw new Error(`Suggestion should be called exactly once, but was called ${suggestionMock.mock.calls.length} times`)
  }

  return suggestionMock.mock.calls[0]![0]
}

describe('useEditorMenu', () => {
  beforeEach(() => {
    suggestionMock.mockClear()
  })

  it('skips disabled suggestions with the keyboard and ignores their pointer and direct commands', async () => {
    const disabled = { label: 'Blocked', disabled: true }
    const items = reactive([{ label: 'First', disabled: false }, disabled, { label: 'Last', disabled: false }])
    const options = createOptions({ items })
    const menu = useEditorMenu(options)
    const config = getSuggestionConfig()
    const handlers = config.render()
    const command = vi.fn()
    const key = (key: string) => handlers.onKeyDown({ event: new KeyboardEvent('keydown', { key }) })
    try {
      handlers.onStart({ items, command })
      const blocked = options.editor.view.dom.parentElement!.querySelector('[role="option"][aria-disabled="true"]')!
      expect(blocked.getAttribute('aria-selected')).toBe('false')
      blocked.dispatchEvent(new MouseEvent('mouseenter'))
      blocked.dispatchEvent(new MouseEvent('mousedown'))
      expect(command).not.toHaveBeenCalled()
      config.command({ props: disabled })
      expect(options.onSelect).not.toHaveBeenCalled()
      key('Enter')
      expect(command).toHaveBeenLastCalledWith(items[0])
      key('ArrowDown')
      key('Tab')
      expect(command).toHaveBeenLastCalledWith(items[2])
      items[2]!.disabled = true
      await nextTick()
      const rows = options.editor.view.dom.parentElement!.querySelectorAll('[role="option"]')
      expect(rows[0]!.getAttribute('aria-selected')).toBe('true')
      expect(rows[2]!.getAttribute('aria-disabled')).toBe('true')
      handlers.onUpdate({ items: [disabled], command })
      expect(key('Enter')).toBe(false)
      expect(key('Tab')).toBe(false)
      expect(key('Escape')).toBe(true)
      expect(command).toHaveBeenCalledTimes(2)
    } finally {
      menu.destroy()
    }
  })

  it('keeps the selected command when other suggestions change availability', async () => {
    const items = reactive(['A', 'B', 'C', 'D'].map(label => ({ label, disabled: label === 'D' })))
    const options = createOptions({ items })
    const menu = useEditorMenu(options)
    const handlers = getSuggestionConfig().render()
    const command = vi.fn()
    const key = (key: string) => handlers.onKeyDown({ event: new KeyboardEvent('keydown', { key }) })
    try {
      handlers.onStart({ items, command })
      await nextTick()
      key('ArrowDown')
      items[0]!.disabled = true
      items[3]!.disabled = false
      await nextTick()
      const rows = options.editor.view.dom.parentElement!.querySelectorAll('[role="option"]')
      expect(rows[1]!.getAttribute('aria-selected')).toBe('true')
      key('Enter')
      expect(command).toHaveBeenCalledWith(items[1])
    } finally {
      menu.destroy()
    }
  })

  it('keeps selection across shorter results and resets it on a new session', async () => {
    const items = ['A', 'B', 'C', 'D', 'E'].map(label => ({ label }))
    const options = createOptions({ items })
    const menu = useEditorMenu(options)
    const handlers = getSuggestionConfig().render()
    const command = vi.fn()
    const key = (key: string) => handlers.onKeyDown({ event: new KeyboardEvent('keydown', { key }) })
    try {
      handlers.onStart({ items, command })
      await nextTick()
      for (let i = 0; i < 3; i++) key('ArrowDown')
      handlers.onUpdate({ items: [items[0], items[3], items[4]], command })
      await nextTick()
      key('Enter')
      expect(command).toHaveBeenLastCalledWith(items[3])
      handlers.onExit()
      handlers.onStart({ items: [items[4], items[0]], command })
      await nextTick()
      key('Enter')
      expect(command).toHaveBeenLastCalledWith(items[4])
    } finally {
      menu.destroy()
    }
  })

  it('forwards suggestion matching options', () => {
    useEditorMenu(createOptions({
      suggestion: {
        allowedPrefixes: null,
        allowSpaces: true,
        startOfLine: true
      }
    }))

    const config = getSuggestionConfig()

    expect(config.allowedPrefixes).toBeNull()
    expect(config.allowSpaces).toBe(true)
    expect(config.startOfLine).toBe(true)
    expect(config.char).toBe(':')
  })

  it('keeps existing defaults when suggestion is omitted', () => {
    useEditorMenu(createOptions())

    const config = getSuggestionConfig()
    const items = config.items({ query: 'al' })

    expect(config).not.toHaveProperty('allowedPrefixes')
    expect(items).toEqual([{ label: 'Alpha' }])
  })

  it('keeps plugin identity fields authoritative over suggestion overrides', () => {
    const wrongPluginKey = new PluginKey('wrong-plugin-key')
    const wrongEditor = createEditor()

    useEditorMenu(createOptions({
      suggestion: {
        pluginKey: wrongPluginKey,
        editor: wrongEditor,
        char: '@'
      } as Partial<SuggestionOptions>
    }))

    const config = getSuggestionConfig()

    expect(config.pluginKey).not.toBe(wrongPluginKey)
    expect(config.editor).not.toBe(wrongEditor)
    expect(config.char).toBe(':')
  })

  it('keeps menu callbacks authoritative over suggestion overrides', () => {
    const suggestionItems = vi.fn(() => [])
    const suggestionCommand = vi.fn()
    const suggestionRender = vi.fn()

    useEditorMenu(createOptions({
      suggestion: {
        items: suggestionItems,
        command: suggestionCommand,
        render: suggestionRender
      } as Partial<SuggestionOptions>
    }))

    const config = getSuggestionConfig()

    expect(config.items).not.toBe(suggestionItems)
    expect(config.command).not.toBe(suggestionCommand)
    expect(config.render).not.toBe(suggestionRender)
  })

  it('types suggestion options on the composable and component props', () => {
    type ExpectedType = Omit<Partial<SuggestionOptions>, 'pluginKey' | 'editor' | 'char' | 'items' | 'command' | 'render'> | undefined

    expectTypeOf<EditorMenuOptions<{ label: string }>['suggestion']>().toEqualTypeOf<ExpectedType>()
    expectTypeOf<EditorSuggestionMenuProps['suggestion']>().toEqualTypeOf<ExpectedType>()
    expectTypeOf<EditorMentionMenuProps['suggestion']>().toEqualTypeOf<ExpectedType>()
    expectTypeOf<EditorEmojiMenuProps['suggestion']>().toEqualTypeOf<ExpectedType>()
  })
})

describe('editorMenuOrigin', () => {
  it.each([
    ['bottom-start', 'left top', 'right top'],
    ['bottom-end', 'right top', 'left top'],
    ['top-start', 'left bottom', 'right bottom'],
    ['top-end', 'right bottom', 'left bottom'],
    ['top', 'center bottom', 'center bottom'],
    ['bottom', 'center top', 'center top'],
    ['right-start', 'left top', 'left top'],
    ['left-end', 'right bottom', 'right bottom'],
    ['right', 'left center', 'left center']
  ] as const)('anchors %s in both directions', (placement, ltr, rtl) => {
    expect(editorMenuOrigin(placement, false)).toBe(ltr)
    expect(editorMenuOrigin(placement, true)).toBe(rtl)
  })
})
