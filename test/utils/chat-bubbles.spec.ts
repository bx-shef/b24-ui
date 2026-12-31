import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { describe, it, expect } from 'vitest'
import { tv } from '../../src/runtime/utils/tv'
import theme from '../../src/runtime/theme/chat-message'

/**
 * bx-shef/b24-ui#312: both sides of a chat were the same green bubble with a hard-coded
 * #dff6c1. The user's message is a bubble coloured from tokens; the assistant answers on
 * the page surface.
 */
const msg = (variant: string): any => (tv(theme as any) as any)({ variant })

describe('chat bubbles (#312)', () => {
  it('message bubble takes its colours from tokens, no hex', () => {
    const content = msg('message').content()
    expect(content).toContain('var(--ui-color-design-tinted-success-bg)')
    expect(content).not.toMatch(/#[0-9a-f]{3,8}\b/i)
  })

  it('naked has no bubble', () => {
    const content = msg('naked').content()
    expect(content).toContain('[--b24ui-default-background:transparent]')
    expect(content).toContain('[--b24ui-default-border-width:0]')
    expect(content).not.toMatch(/\bpx-3\b/)
  })

  it('ChatMessages: user is a bubble, assistant is naked by default', () => {
    const src = readFileSync(resolve(__dirname, '../../src/runtime/components/ChatMessages.vue'), 'utf8')
    expect(src).toMatch(/userProps = toRef\(\(\) => defu\(props\.user, \{[^}]*variant: 'message'/)
    expect(src).toMatch(/assistantProps = toRef\(\(\) => defu\(props\.assistant, \{[^}]*variant: 'naked'/)
  })
})
