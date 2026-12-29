import { describe, expect, it } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import { nextTick } from 'vue'
import Dialog from '../../src/runtime/components/FieldCatalogDialog.vue'
import { field } from '../fixtures/filter'

const fields = [
  { ...field('id', 'ID', 'integer'), required: true },
  { ...field('note', 'Комментарий', 'string'), disabled: true },
  { ...field('utm', 'UTM', 'string'), group: 'Сделка', defaultFilter: true },
  { ...field('utm', 'UTM', 'string', 'crm.contact'), group: 'Контакт', defaultColumn: true },
  field('UF', 'Другое', 'string')
]
const saved = [fields[1]!.key, fields[4]!.key]
const click = async (text: string) => {
  const button = Array.from(document.querySelectorAll<HTMLButtonElement>('[role=dialog] button')).find(el => el.textContent?.trim() === text)!
  button.click()
  await nextTick()
}
describe('FieldCatalogDialog', () => {
  it.each(['filter', 'columns'] as const)('labels the whole field and select-all row in %s mode', async (mode) => {
    const wrapper = await mountSuspended(Dialog, { props: { open: true, fields, mode, modelValue: [] } })
    const dialog = document.querySelector('[role=dialog]')!
    for (const selector of ['section[aria-label="Контакт"]', '[data-slot=controls]']) {
      const row = dialog.querySelector<HTMLElement>(selector)!
      const label = row.querySelector<HTMLElement>('[data-slot=label]')!
      const box = row.querySelector<HTMLElement>('[role=checkbox]')!
      expect(label.closest('label')?.contains(box)).toBe(true)
    }
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    wrapper.unmount()
  })
  it('limits selection to matches and preserves locked and unrelated keys', async () => {
    const wrapper = await mountSuspended(Dialog, { props: { open: true, fields, mode: 'filter', modelValue: saved } })
    const input = document.querySelector<HTMLInputElement>('[role=dialog] input')!
    input.value = 'utm'
    input.dispatchEvent(new Event('input'))
    await nextTick()
    document.querySelector<HTMLButtonElement>('[data-slot=controls] [role=checkbox]')!.click()
    await nextTick()
    await click('Применить')
    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual([[...saved, fields[0]!.key, fields[2]!.key, fields[3]!.key]])
    expect(saved).toHaveLength(2)
    wrapper.unmount()
  })
  it.each(['filter', 'columns'] as const)('uses separate defaults for %s', async (mode) => {
    const wrapper = await mountSuspended(Dialog, { props: { open: true, fields, mode, modelValue: saved } })
    await click('По умолчанию')
    await click('Применить')
    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual([[fields[0]!.key, fields[1]!.key, fields[mode === 'filter' ? 2 : 3]!.key]])
    wrapper.unmount()
  })
  it('filters groups without losing hidden selections and restores the group on demand', async () => {
    const wrapper = await mountSuspended(Dialog, { props: { open: true, fields, mode: 'filter', modelValue: [fields[3]!.key] } })
    const dialog = document.querySelector('[role=dialog]')!
    const group = dialog.querySelector<HTMLButtonElement>('[aria-label="Группы полей"] button[title="Контакт"]')!
    expect(group.getAttribute('aria-pressed')).toBe('true')
    expect(dialog.querySelectorAll('h3 [role=checkbox]')).toHaveLength(0)
    expect(dialog.textContent).not.toContain('Очистить всё')
    await click('Контакт')
    expect(group.getAttribute('aria-pressed')).toBe('false')
    expect(dialog.querySelector('section[aria-label="Контакт"]')).toBeNull()
    const all = dialog.querySelector<HTMLButtonElement>('[data-slot=controls] [role=checkbox]')!
    all.click()
    await nextTick()
    all.click()
    await nextTick()
    await click('Контакт')
    expect(dialog.querySelector('section[aria-label="Контакт"] [role=checkbox]')?.getAttribute('aria-checked')).toBe('true')
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    await click('Применить')
    expect(wrapper.emitted('update:modelValue')?.[0]).toEqual([[fields[3]!.key, fields[0]!.key]])
    wrapper.unmount()
  })
  it('closes without saving the filter draft on cancel', async () => {
    const wrapper = await mountSuspended(Dialog, { props: { open: true, fields, mode: 'filter', modelValue: saved } })
    await click('По умолчанию')
    await click('Контакт')
    const input = document.querySelector<HTMLInputElement>('[role=dialog] input')!
    input.value = 'utm'
    input.dispatchEvent(new Event('input'))
    await nextTick()
    await click('Отменить')
    expect(wrapper.emitted('cancel')).toEqual([[]])
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    expect(wrapper.emitted('update:open')).toEqual([[false]])
    wrapper.unmount()
  })
  it('discards changes on cancel', async () => {
    const wrapper = await mountSuspended(Dialog, { props: { open: true, fields, mode: 'columns', modelValue: saved } })
    const all = document.querySelector<HTMLButtonElement>('[data-slot=controls] [role=checkbox]')!
    all.click()
    await nextTick()
    expect(all.getAttribute('aria-checked')).toBe('true')
    all.click()
    await nextTick()
    expect(all.getAttribute('aria-checked')).toBe('false')
    await click('Отмена')
    expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    expect(wrapper.emitted('update:open')).toEqual([[false]])
    wrapper.unmount()
  })
})

it('publishes live field changes before closing and keeps the opening selection for cancel', async () => {
  const wrapper = await mountSuspended(Dialog, { props: { open: true, live: true, fields, mode: 'filter', modelValue: saved } })
  const input = document.querySelector<HTMLInputElement>('[role=dialog] input')!
  input.value = 'utm'
  input.dispatchEvent(new Event('input'))
  await nextTick()
  document.querySelector<HTMLButtonElement>('section[aria-label="Контакт"] [role=checkbox]')!.click()
  await nextTick()
  const expected = [...saved, fields[0]!.key, fields[3]!.key]
  expect(wrapper.emitted('update:modelValue')?.[0]).toEqual([expected])
  await wrapper.setProps({ modelValue: expected })
  expect(input.value).toBe('utm')
  await click('Отменить')
  expect(wrapper.emitted('update:modelValue')?.[1]).toEqual([[...saved, fields[0]!.key]])
  expect(wrapper.emitted('update:open')).toEqual([[false]])
  wrapper.unmount()
})

it.each(['filter', 'columns'] as const)('clears a failed search without changing locked choices in %s', async (mode) => {
  const wrapper = await mountSuspended(Dialog, { props: { open: true, fields, mode, modelValue: saved } })
  const dialog = document.querySelector('[role=dialog]')!
  const input = dialog.querySelector<HTMLInputElement>('input')!
  input.value = 'Склад'
  input.dispatchEvent(new Event('input'))
  await nextTick()
  expect(dialog.querySelector('[data-slot=empty]')?.textContent).toContain('Не найдено')
  dialog.querySelector<HTMLButtonElement>('[aria-label="Очистить поиск по полям"]')!.click()
  await nextTick()
  expect(input.value).toBe('')
  expect(dialog.querySelector('[data-slot=empty]')).toBeNull()
  expect(wrapper.emitted('update:modelValue')).toBeUndefined()
  await click('Применить')
  expect(wrapper.emitted('apply')).toEqual([[[...saved, fields[0]!.key]]])
  wrapper.unmount()
})

it('keeps column order in the draft and publishes the order only on apply', async () => {
  const wrapper = await mountSuspended(Dialog, { props: {
    open: true, fields, mode: 'columns', reorderable: true, modelValue: saved, title: 'Настройки', columns: 1
  } })
  document.querySelector<HTMLButtonElement>('[aria-label="Выше Другое"]')!.click()
  await nextTick()
  const order = [saved[1], saved[0], fields[0]!.key]
  expect(wrapper.emitted('reorder')).toEqual([[order]])
  expect(wrapper.emitted('update:modelValue')).toBeUndefined()
  await click('Применить')
  expect(wrapper.emitted('update:modelValue')).toEqual([[order]])
  wrapper.unmount()
})
