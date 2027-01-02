import { createSSRApp, defineComponent, h, ref } from 'vue'
import { renderToString } from 'vue/server-renderer'
import { describe, it, expect, vi } from 'vitest'
import { axe } from 'vitest-axe'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import { flushPromises } from '@vue/test-utils'
import { renderEach } from '../component-render'
import Carousel from '../../src/runtime/components/Carousel.vue'
import fr from '../../src/runtime/locale/fr'

import SignIcon from '@bitrix24/b24icons-vue/main/SignIcon'
import Cross30Icon from '@bitrix24/b24icons-vue/actions/Cross30Icon'

const CarouselWrapper = defineComponent({
  components: {
    B24Carousel: Carousel as any
  },
  template: `<B24Carousel v-slot="{ item }">
  <img :src="item.src" :alt="item.alt" width="300" height="300" class="rounded-lg">
</B24Carousel>`
})

describe('Carousel', () => {
  const items = [
    { src: 'https://picsum.photos/600/600?random=1', alt: 'Image 1' },
    { src: 'https://picsum.photos/600/600?random=2', alt: 'Image 2' },
    { src: 'https://picsum.photos/600/600?random=3', alt: 'Image 3' },
    { src: 'https://picsum.photos/600/600?random=4', alt: 'Image 4' },
    { src: 'https://picsum.photos/600/600?random=5', alt: 'Image 5' },
    { src: 'https://picsum.photos/600/600?random=6', alt: 'Image 6' }
  ]

  const props = { items }

  // First in the file and unmounted after: `useLocale` is shared on the client, so a
  // mounted component from an earlier test would keep serving its `en` context.
  it.each([
    ['without dots', { arrows: true }],
    ['with dots', { arrows: true, dots: true }]
  ])('translates every label %s', async (_, extraProps) => {
    const wrapper = await mountSuspended(Carousel, {
      props: { items, ...extraProps },
      global: { provide: { [Symbol.for('bitrix24-ui.locale-context')]: ref(fr) } }
    })
    await flushPromises()

    const labels = wrapper.findAll('[aria-label], [aria-roledescription]').flatMap(el => [el.attributes('aria-label'), el.attributes('aria-roledescription')]).filter(Boolean)
    expect(labels.length).toBeGreaterThan(0)
    expect(labels.filter(label => /slide|carousel|choose|previous|next|\bof\b/i.test(label!))).toEqual([])
    expect(wrapper.find('[data-slot="root"]').attributes('aria-roledescription')).toBe('carrousel')

    wrapper.unmount()
  })

  renderEach(CarouselWrapper, [
    // Props
    ['with items', { props }],
    ['with orientation vertical', { props: { ...props, orientation: 'vertical' } }],
    ['with arrows', { props: { ...props, arrows: true } }],
    ['with prev', { props: { ...props, arrows: true, prev: { color: 'air-primary' } } }],
    ['with prevIcon', { props: { ...props, arrows: true, prevIcon: SignIcon } }],
    ['with next', { props: { ...props, arrows: true, next: { color: 'air-primary' } } }],
    ['with nextIcon', { props: { ...props, arrows: true, nextIcon: Cross30Icon } }],
    ['with dots', { props: { ...props, dots: true } }],
    ['with defaultValue', { props: { ...props, dots: true, defaultValue: 2 } }],
    ['with fade', { props: { ...props, fade: true } }],
    ['with as', { props: { ...props, as: 'nav' } }],
    ['with class', { props: { ...props, class: 'w-full max-w-xs' } }],
    ['with b24ui', { props: { ...props, b24ui: { viewport: 'h-[320px]' } } }]
  ])

  it('emits update:modelValue when navigating', async () => {
    const wrapper = await mountSuspended(Carousel, {
      props: { items, arrows: true, dots: true }
    })

    await wrapper.find('[data-slot="next"]').trigger('click')
    await flushPromises()
    expect(wrapper.emitted('update:modelValue')?.[0]?.[0]).toBe(1)

    await wrapper.findAll('[data-slot="dot"]')[4]!.trigger('click')
    await flushPromises()
    expect(wrapper.emitted('update:modelValue')?.[1]?.[0]).toBe(4)
  })

  it.each([false, true])('clamps the current slide when items shrink (fade: %s)', async (fade) => {
    const wrapper = await mountSuspended(Carousel, {
      props: { items, fade, defaultValue: 5 }
    })

    await wrapper.setProps({ items: items.slice(0, 2) })
    await flushPromises()
    expect(wrapper.emitted('update:modelValue')?.at(-1)?.[0]).toBe(1)
  })

  it('renders the dots as tabs with one tab stop', async () => {
    const wrapper = await mountSuspended(Carousel, {
      props: { items, dots: true }
    })

    expect(wrapper.find('[data-slot="dots"]').attributes('role')).toBe('tablist')
    const dots = wrapper.findAll('[data-slot="dot"]')
    expect(dots.map(dot => dot.attributes('tabindex'))).toEqual(['0', '-1', '-1', '-1', '-1', '-1'])
    expect(dots[0]!.attributes('aria-selected')).toBe('true')
    expect(dots[0]!.attributes('aria-label')).toBe('1 of 6')

    const slides = wrapper.findAll('[data-slot="item"]')
    slides.forEach((slide, index) => {
      expect(slide.attributes('role')).toBe('tabpanel')
      expect(dots[index]!.attributes('aria-controls')).toBe(slide.attributes('id'))
      expect(slide.attributes('aria-labelledby')).toBe(dots[index]!.attributes('id'))
      expect(slide.attributes('aria-label')).toBeUndefined()
      expect(slide.attributes('aria-roledescription')).toBeUndefined()
    })
  })

  it('follows a controlled index and exposes the active item to the slot', async () => {
    const wrapper = await mountSuspended(Carousel, {
      props: { items, dots: true, modelValue: 1 },
      slots: { default: ({ index, active }: { index: number, active: boolean }) => active ? String(index) : '' }
    })
    try {
      expect(wrapper.get('[data-slot="container"]').text()).toBe('1')
      await wrapper.setProps({ modelValue: 3 })
      await flushPromises()
      expect(wrapper.get('[data-slot="container"]').text()).toBe('3')
      expect(wrapper.findAll('[role="tab"]')[3]!.attributes('aria-selected')).toBe('true')
    } finally {
      wrapper.unmount()
    }
  })

  it('forwards programmatic rotation changes to the playing model', async () => {
    const wrapper = await mountSuspended(Carousel, { props: { items, autoplay: true, defaultPlaying: false } })
    try {
      const vm = wrapper.vm as unknown as { play: () => boolean, stop: () => boolean }
      vm.play()
      await flushPromises()
      vm.stop()
      await flushPromises()
      expect(wrapper.emitted('update:playing')).toEqual([[true], [false]])
    } finally {
      wrapper.unmount()
    }
  })

  it('keeps unavailable arrows focusable without invoking user callbacks', async () => {
    const prev = vi.fn()
    const next = vi.fn()
    const wrapper = await mountSuspended(Carousel, {
      props: { items: items.slice(0, 2), arrows: true, prev: { onClick: prev }, next: { onClick: next } }
    })
    try {
      const back = wrapper.get('[data-slot="prev"]')
      const forward = wrapper.get('[data-slot="next"]')
      expect(back.attributes('aria-disabled')).toBe('true')
      expect(back.attributes('disabled')).toBeUndefined()
      await back.trigger('click')
      expect(prev).not.toHaveBeenCalled()
      await forward.trigger('click')
      await flushPromises()
      await forward.trigger('click')
      expect(next).toHaveBeenCalledTimes(1)
      await back.trigger('click')
      expect(prev).toHaveBeenCalledTimes(1)
    } finally {
      wrapper.unmount()
    }
  })

  it('bounds the initial fade index and rejects invalid navigation', async () => {
    const wrapper = await mountSuspended(Carousel, { props: { items, fade: true, dots: true, defaultValue: 99 } })
    try {
      const vm = wrapper.vm as unknown as { scrollTo: (index: number) => boolean }
      expect(vm.scrollTo(Number.NaN)).toBe(false)
      expect(vm.scrollTo(1.5)).toBe(false)
      expect(wrapper.findAll('[role="tab"]')[5]!.attributes('aria-selected')).toBe('true')
    } finally {
      wrapper.unmount()
    }
  })

  it('retains the initial index when items arrive asynchronously', async () => {
    const wrapper = await mountSuspended(Carousel, { props: { items: [], defaultValue: 2, dots: true } })
    try {
      await wrapper.setProps({ items })
      await flushPromises()
      expect(wrapper.findAll('[role="tab"]')[2]!.attributes('aria-selected')).toBe('true')
    } finally {
      wrapper.unmount()
    }
  })

  it('waits for async slides before starting the autoplay timer', async () => {
    const wrapper = await mountSuspended(Carousel, { props: { items: [], defaultValue: 2, dots: true } })
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    try {
      await wrapper.setProps({ autoplay: { delay: 100 } })
      await vi.advanceTimersByTimeAsync(250)
      expect(wrapper.emitted('update:modelValue')).toBeUndefined()
      await wrapper.setProps({ items })
      await flushPromises()
      expect(wrapper.findAll('[role="tab"]')[2]!.attributes('aria-selected')).toBe('true')
    } finally {
      wrapper.unmount()
      vi.useRealTimers()
    }
  })

  it('honors reduced motion when rotation becomes available after mount', async () => {
    const matchMedia = window.matchMedia.bind(window)
    const media = vi.spyOn(window, 'matchMedia').mockImplementation(query =>
      matchMedia(query.includes('prefers-reduced-motion') ? '(min-width: 0px)' : query)
    )
    try {
      const wrapper = await mountSuspended(Carousel, { props: { items: [], autoScroll: true } })
      try {
        await wrapper.setProps({ items })
        await flushPromises()
        expect(wrapper.emitted('update:playing')).toEqual([[false]])
      } finally {
        wrapper.unmount()
      }
    } finally {
      media.mockRestore()
    }
  })

  it('does not start rotating under focus when async slides arrive', async () => {
    const wrapper = await mountSuspended(Carousel, { attachTo: document.body, props: { items: [], autoplay: true } })
    try {
      const viewport = wrapper.get('[data-slot="viewport"]').element as HTMLElement
      viewport.focus()
      expect(document.activeElement).toBe(viewport)
      await wrapper.setProps({ items })
      await flushPromises()
      expect(wrapper.emitted('update:playing')).toEqual([[false]])
    } finally {
      wrapper.unmount()
    }
  })

  it('does not navigate without slides', async () => {
    const wrapper = await mountSuspended(Carousel, { props: { items: [] } })
    try {
      const vm = wrapper.vm as unknown as { scrollTo: (index: number) => boolean }
      expect(vm.scrollTo(1)).toBe(false)
      expect(wrapper.emitted('update:modelValue')).toBeUndefined()
    } finally {
      wrapper.unmount()
    }
  })

  it('normalizes non-finite group sizes before server rendering', async () => {
    const html = await renderToString(createSSRApp({ render: () => h(Carousel, { items, dots: true, slidesToScroll: Infinity }) }))
    expect(html.match(/role="tab"/g)).toHaveLength(items.length)
  })

  it('emits settle once the slides rest', async () => {
    const wrapper = await mountSuspended(Carousel, {
      props: { items, arrows: true, fade: true }
    })

    await wrapper.find('[data-slot="next"]').trigger('click')
    await flushPromises()
    expect(wrapper.emitted('settle')?.at(-1)?.[0]).toBe(1)
  })

  it('renders the dot slot in each dot', async () => {
    const wrapper = await mountSuspended(Carousel, {
      props: { items, dots: true },
      slots: { dot: ({ index, active }: { index: number, active: boolean }) => `${index}:${active}` }
    })

    expect(wrapper.findAll('[data-slot="dot"]').map(dot => dot.text())).toEqual(['0:true', '1:false', '2:false', '3:false', '4:false', '5:false'])
  })

  it('exposes navigation methods', async () => {
    const wrapper = await mountSuspended(Carousel, {
      props: { items }
    })
    const vm = wrapper.vm as unknown as { snapCount: number, canScrollPrev: boolean, scrollNext: () => boolean, scrollTo: (index: number) => boolean }

    expect(vm.snapCount).toBe(6)
    expect(vm.canScrollPrev).toBe(false)
    expect(vm.scrollNext()).toBe(true)
    await flushPromises()
    expect(wrapper.emitted('update:modelValue')?.[0]?.[0]).toBe(1)
    expect(vm.canScrollPrev).toBe(true)
    expect(vm.scrollTo(4)).toBe(true)
    await flushPromises()
    expect(wrapper.emitted('update:modelValue')?.[1]?.[0]).toBe(4)
  })

  it('passes accessibility tests', async () => {
    const wrapper = await mountSuspended(CarouselWrapper, {
      props: {
        items,
        arrows: true,
        dots: true
      }
    })

    expect(await axe(wrapper.element)).toHaveNoViolations()
  })

  describe('SSR indicators', () => {
    it('renders one dot per slide on the server with the first one active', async () => {
      const html = await renderToString(createSSRApp({ render: () => h(Carousel, { items, dots: true }) }))

      expect(html.match(/role="tab"/g)).toHaveLength(items.length)
      expect(html.match(/aria-selected="true"/g)).toHaveLength(1)
      expect(html.match(/data-state="active"/g)).toHaveLength(1)
    })

    it('hydrates the server dots without mismatch', async () => {
      const render = () => h(Carousel, { items, dots: true, fade: true })
      const container = document.createElement('div')
      container.innerHTML = await renderToString(createSSRApp({ render }))
      document.body.appendChild(container)

      const warn = vi.spyOn(console, 'warn').mockImplementation(() => {})
      const error = vi.spyOn(console, 'error').mockImplementation(() => {})
      const app = createSSRApp({ render })
      app.mount(container)

      const messages = [...warn.mock.calls, ...error.mock.calls].flat().join(' ')
      warn.mockRestore()
      error.mockRestore()

      expect(messages).not.toMatch(/hydration/i)
      expect(container.querySelectorAll('[data-slot="dot"]')).toHaveLength(items.length)

      app.unmount()
      container.remove()
    })
  })
})
