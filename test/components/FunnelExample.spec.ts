import { describe, expect, it } from 'vitest'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import FunnelExample from '../../docs/app/components/content/examples/chat/FunnelExample.vue'
import B24BarList from '../../src/runtime/components/BarList.vue'
import B24Button from '../../src/runtime/components/Button.vue'

describe('BarList funnel example', () => {
  it('exposes both ratios in stage order and distinguishes zero from an absent denominator', async () => {
    const wrapper = await mountSuspended(FunnelExample, { global: { components: { B24BarList, B24Button } } })
    const labels = () => wrapper.findAll('ol li').map(el => el.text().replace(/\s/g, ''))
    expect(labels()[2]).toContain('50%отпредыдущегоэтапа·37,5%отначала')
    expect(labels()[4]).toContain('0%отпредыдущегоэтапа·0%отначала')
    expect(wrapper.findAll('[role=meter]').map(el => el.attributes('aria-valuenow'))).toEqual(['240', '180', '90', '36', '0'])
    await wrapper.get('button').trigger('click')
    expect(labels()[1]).toContain('—отпредыдущегоэтапа·—отначала')
    expect(wrapper.text()).not.toMatch(/NaN|Infinity/)
    expect(wrapper.get('[role=status]').text()).toContain('Нет посещений')
    await wrapper.get('button').trigger('click')
    expect(labels()[3]).toContain('40%отпредыдущегоэтапа·15%отначала')
  })
})
