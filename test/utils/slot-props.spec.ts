import { describe, expect, it } from 'vitest'
import { simplifySlotProps } from '../../docs/utils/slot-props'

describe('component meta slot props', () => {
  it('keeps sibling props including callback signatures', () => {
    const source = 'type Slot = (props: { b24ui: EditorDragHandle[\'b24ui\'], onClick: () => { pos: number } }) => void'
    expect(simplifySlotProps(source)).toBe(source.replace('EditorDragHandle[\'b24ui\']', 'object'))
  })

  it('also recognizes a following property on its own line', () => {
    const source = `interface Props {
  b24ui: Tree['b24ui']
  selected?: boolean
}`
    expect(simplifySlotProps(source)).toContain('b24ui: object\n  selected?: boolean')
  })

  it('does not rewrite unrelated keys, unions or setup expressions', () => {
    const source = 'type T = { ab24ui: A[\'b24ui\'], b24ui: A[\'b24ui\'] | null }\n<script setup>const props = { b24ui: Button[\'b24ui\'] }</script>'
    expect(simplifySlotProps(source)).toBe(source)
  })
})
