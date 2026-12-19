import { describe, expect, it } from 'vitest'
import * as compiler from 'vue/compiler-sfc'
import { difference, prepareChange } from '../../playgrounds/repl/src/playEditor'
import { renderPlayAnswer } from '../../docs/server/utils/playAssistant'

const original = `<script setup lang="ts">
const toast = useToast()
</script>
<template>
  <B24PromoModal title="Итоги" @primary="toast.add({ title: 'OK' })">
    <B24Button label="Показать" color="air-primary" />
  </B24PromoModal>
</template>
<style scoped>.hint { color: red }</style>`
const rename = { component: 'B24Button', field: 'label', from: 'Показать', value: 'Посмотреть' }

describe('Play editor', () => {
  it('preserves all bytes outside the attribute and supports successive edits', () => {
    const first = prepareChange(compiler, original, { changes: [rename] })
    expect(first).toBe(original.replace('Показать', 'Посмотреть'))
    expect(difference(original, first)).not.toContain('useToast')
    const next = prepareChange(compiler, first, { changes: [
      { ...rename, field: 'color', from: 'air-primary', value: 'success' },
      { ...rename, field: 'pulse', from: '', value: 'on' }
    ] })
    expect(next).toContain('air-primary-success')
    expect(next).toContain('motion-safe:animate-pulse')
    expect(next).toContain('Посмотреть')
  })

  it('adds a modal with a local close button without replacing script or styles', () => {
    const response = renderPlayAnswer(JSON.stringify({ message: 'OK', append: [
      { type: 'modal', label: 'Открыть', items: [{ type: 'button', label: 'Закрыть', close: true }] }
    ] }))
    const next = prepareChange(compiler, original, response)
    expect(next).toContain('@click="close()"')
    expect(next).toContain('useToast()')
    expect(next).toContain('<style scoped>')
    expect(next).toContain('B24PromoModal')
    expect(next).not.toContain('open1')
  })

  it('selects one of two buttons, removes pulse and appends inside empty templates', () => {
    const code = '<template><B24Button label="A"/><B24Button label="B"/></template>'
    const pulse = { ...rename, target: 'B', field: 'pulse', from: '', value: 'on' }
    const after = prepareChange(compiler, code, { changes: [pulse] })
    expect(after).toContain('<B24Button label="A"/><B24Button class="motion-safe:animate-pulse" label="B"/>')
    expect(prepareChange(compiler, after, { changes: [{ ...pulse, value: 'off' }] })).not.toContain('pulse')
    const added = prepareChange(compiler, '<template />', { append: '<B24Button />' })
    expect(compiler.parse(added).descriptor.template?.content).toContain('<B24Button />')
  })

  it('rejects ambiguous, executable or invalid changes', () => {
    const update = (code: string, fields = {}) => prepareChange(compiler, code, { changes: [{ ...rename, ...fields }] })
    expect(() => update(original.replace('</B24PromoModal>', '<B24Button label="Показать" /></B24PromoModal>'))).toThrow()
    expect(() => update(original.replace('label=', ':label='), { from: '' })).toThrow()
    expect(() => update(original, { field: '@click' })).toThrow()
    expect(() => update(original, { value: '{{fetch()}}' })).toThrow()
    expect(update(original, { value: '" @click="fetch()' })).toContain('label="&quot; @click=&quot;fetch()"')
    expect(() => prepareChange(compiler, original, { code: '<template><div></template>' })).toThrow()
    expect(() => prepareChange(compiler, original, { code: '<template>{{ a + }}</template>' })).toThrow()
    expect(() => renderPlayAnswer(JSON.stringify({ message: 'OK', append: [], items: [] }))).toThrow()
  })
})
