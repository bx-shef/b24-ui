import { describe, it, expect, afterEach } from 'vitest'
import { ref, nextTick } from 'vue'
import { useResizable, resolveResizableSizes } from '../../src/runtime/composables/useResizable'
import { dashboardSidebarSizes, dashboardPanelSizes } from '../../src/runtime/utils/dashboard'

// A fake pointer event carrying just what the handlers read.
function mouseEvent(clientX = 0): MouseEvent {
  return { clientX, preventDefault() {}, stopPropagation() {} } as unknown as MouseEvent
}

function touchEvent(clientX = 0): TouchEvent {
  return { touches: [{ clientX }], preventDefault() {}, stopPropagation() {} } as unknown as TouchEvent
}

// An element with a known width whose parent has a known width, so the
// percentage math in the drag handlers is deterministic.
function mockEl(width = 100, parentWidth = 200): HTMLElement {
  const parent = document.createElement('div')
  Object.defineProperty(parent, 'offsetWidth', { value: parentWidth, configurable: true })
  const el = document.createElement('div')
  parent.appendChild(el)
  el.getBoundingClientRect = () => ({ width, height: 0, top: 0, left: 0, right: 0, bottom: 0, x: 0, y: 0, toJSON: () => ({}) })
  return el
}

describe('useResizable', () => {
  afterEach(() => {
    // The corrupted-storage tests write real localStorage/cookies; keep them out of other suites.
    localStorage.clear()
    for (const cookie of document.cookie.split(';')) {
      const name = cookie.split('=')[0]!.trim()
      if (name) {
        document.cookie = `${name}=; expires=Thu, 01 Jan 1970 00:00:00 GMT; path=/`
      }
    }
  })

  describe('defaults', () => {
    it('exposes sensible defaults', () => {
      const r = useResizable('def', { persistent: false })

      expect(r.size.value).toBe(0)
      expect(r.isDragging.value).toBe(false)
      expect(r.isCollapsed.value).toBe(false)
    })

    it('uses the provided default size', () => {
      const r = useResizable('ds', { persistent: false, defaultSize: 42 })

      expect(r.size.value).toBe(42)
    })
  })

  describe('collapse', () => {
    it('toggles collapse and reports the collapsed size while collapsed', () => {
      const r = useResizable('col', { persistent: false, collapsible: true, defaultSize: 60, collapsedSize: 5 })

      expect(r.isCollapsed.value).toBe(false)
      expect(r.size.value).toBe(60)

      r.collapse()
      expect(r.isCollapsed.value).toBe(true)
      expect(r.size.value).toBe(5)

      // Expanding restores the previous size.
      r.collapse()
      expect(r.isCollapsed.value).toBe(false)
      expect(r.size.value).toBe(60)
    })

    it('accepts an explicit collapsed value', () => {
      const r = useResizable('col-explicit', { persistent: false, collapsible: true, defaultSize: 30, collapsedSize: 0 })

      r.collapse(true)
      expect(r.isCollapsed.value).toBe(true)

      r.collapse(true)
      expect(r.isCollapsed.value).toBe(true)
    })

    it('does nothing when collapsible is false', () => {
      const r = useResizable('no-col', { persistent: false, collapsible: false, defaultSize: 30 })

      r.collapse(true)

      expect(r.isCollapsed.value).toBe(false)
      expect(r.size.value).toBe(30)
    })

    it('syncs with an external collapsed ref both ways', async () => {
      const collapsed = ref(false)
      const r = useResizable('ext', { persistent: false, collapsible: true, defaultSize: 50, collapsedSize: 0 }, { collapsed })

      // Internal -> external
      r.collapse(true)
      await nextTick()
      expect(collapsed.value).toBe(true)
      expect(r.isCollapsed.value).toBe(true)

      // External -> internal
      collapsed.value = false
      await nextTick()
      expect(r.isCollapsed.value).toBe(false)
    })
  })

  describe('onDoubleClick', () => {
    it('expands a collapsed panel and resets to the default size', () => {
      const r = useResizable('dbl', { persistent: false, collapsible: true, defaultSize: 40, collapsedSize: 0 })
      r.el.value = mockEl()

      r.collapse(true)
      expect(r.size.value).toBe(0)

      r.onDoubleClick(mouseEvent())

      expect(r.isCollapsed.value).toBe(false)
      expect(r.size.value).toBe(40)
    })
  })

  describe('mouse drag', () => {
    it.each(['left', 'start'] as const)('starts dragging on %s, resizes as a percentage, then stops on mouseup', (side) => {
      const r = useResizable('drag', { persistent: false, unit: '%', side, minSize: 0, maxSize: 100 })
      r.el.value = mockEl(100, 200)

      r.onMouseDown(mouseEvent(0))
      expect(r.isDragging.value).toBe(true)

      // width 100 + 50px delta = 150px over a 200px parent = 75%.
      document.dispatchEvent(new MouseEvent('mousemove', { clientX: 50 }))
      expect(r.size.value).toBe(75)

      document.dispatchEvent(new MouseEvent('mouseup'))
      expect(r.isDragging.value).toBe(false)
    })

    it('clamps the size to maxSize', () => {
      const r = useResizable('clamp', { persistent: false, unit: '%', side: 'left', minSize: 10, maxSize: 60 })
      r.el.value = mockEl(100, 200)

      r.onMouseDown(mouseEvent(0))
      // 100 + 300 = 400px over 200px = 200%, clamped to 60.
      document.dispatchEvent(new MouseEvent('mousemove', { clientX: 300 }))
      expect(r.size.value).toBe(60)

      document.dispatchEvent(new MouseEvent('mouseup'))
    })

    it('ignores drag when not resizable', () => {
      const r = useResizable('not-resizable', { persistent: false, resizable: false })
      r.el.value = mockEl(100, 200)

      r.onMouseDown(mouseEvent(0))

      expect(r.isDragging.value).toBe(false)
    })
  })

  describe('corrupted storage (#6517)', () => {
    it('recovers with defaults when localStorage holds a literal null', () => {
      // A literal `"null"` JSON-parses to `null`, bypassing the storage initial value.
      localStorage.setItem('corrupted-local', 'null')

      const r = useResizable('corrupted-local', { storage: 'local', collapsible: true, defaultSize: 25 })

      expect(r.isCollapsed.value).toBe(false)
      expect(r.size.value).toBe(25)

      r.collapse(true)
      expect(r.isCollapsed.value).toBe(true)
    })

    it('recovers with defaults when the persisted cookie parses to null', () => {
      document.cookie = 'corrupted-cookie=null; path=/'

      const r = useResizable('corrupted-cookie', { collapsible: true, defaultSize: 25 })

      expect(r.isCollapsed.value).toBe(false)
      expect(r.size.value).toBe(25)
    })
  })

  describe('touch drag', () => {
    it('starts dragging on touchstart and stops on touchend', () => {
      const r = useResizable('touch', { persistent: false })
      r.el.value = mockEl(100, 200)

      r.onTouchStart(touchEvent(0))
      expect(r.isDragging.value).toBe(true)

      document.dispatchEvent(new Event('touchend'))
      expect(r.isDragging.value).toBe(false)
    })
  })

  describe('sizes per unit (#256)', () => {
    it('picks the default set of the unit', () => {
      expect(resolveResizableSizes(dashboardSidebarSizes, 'px', {})).toEqual({ minSize: 200, maxSize: 250, defaultSize: 240, collapsedSize: 66 })
      expect(resolveResizableSizes(dashboardSidebarSizes, 'rem', {})).toEqual({ minSize: 12.5, maxSize: 15.625, defaultSize: 15, collapsedSize: 4.125 })
      expect(resolveResizableSizes(dashboardSidebarSizes, '%', {})).toEqual({ minSize: 10, maxSize: 20, defaultSize: 15, collapsedSize: 0 })
      expect(resolveResizableSizes(dashboardSidebarSizes, undefined, {})).toEqual(dashboardSidebarSizes.px)
    })

    it('the rem set is the px set over 16', () => {
      for (const key of ['minSize', 'maxSize', 'defaultSize', 'collapsedSize'] as const) {
        expect(dashboardSidebarSizes.rem[key]).toBe(dashboardSidebarSizes.px[key]! / 16)
      }
      expect(dashboardPanelSizes.rem.minSize).toBe(dashboardPanelSizes.px.minSize! / 16)
    })

    it('an explicit size wins, an undefined one does not erase the default', () => {
      expect(resolveResizableSizes(dashboardSidebarSizes, 'rem', { defaultSize: 18, collapsedSize: undefined }))
        .toEqual({ minSize: 12.5, maxSize: 15.625, defaultSize: 18, collapsedSize: 4.125 })
    })

    it('undefined options do not erase the composable defaults', () => {
      const r = useResizable('undef', { persistent: false, defaultSize: undefined, collapsedSize: undefined, unit: undefined })

      expect(r.size.value).toBe(0)
    })

    it('px and rem have no 100 cap on maxSize, percent keeps 100', () => {
      const px = useResizable('cap-px', { persistent: false, unit: 'px', minSize: 0 })
      px.el.value = mockEl(100, 200)
      px.onMouseDown(mouseEvent(0))
      document.dispatchEvent(new MouseEvent('mousemove', { clientX: 400 }))
      document.dispatchEvent(new MouseEvent('mouseup'))
      expect(px.size.value).toBe(500)

      const pct = useResizable('cap-pct', { persistent: false, unit: '%', minSize: 0 })
      pct.el.value = mockEl(100, 200)
      pct.onMouseDown(mouseEvent(0))
      document.dispatchEvent(new MouseEvent('mousemove', { clientX: 400 }))
      document.dispatchEvent(new MouseEvent('mouseup'))
      expect(pct.size.value).toBe(100)
    })
  })

  describe('unit in the persisted value (#256)', () => {
    // The unit check sits on top of both storages; localStorage is real in both test projects,
    // the Vue build's `useCookie` stub keeps nothing, so the cookie case runs where cookies are real.
    const save = (key: string, value: object) => localStorage.setItem(key, JSON.stringify(value))

    it('reads a value saved without a unit as px', () => {
      save('old-px', { size: 300, collapsed: false })

      expect(useResizable('old-px', { storage: 'local', unit: 'px', defaultSize: 240 }).size.value).toBe(300)
    })

    it('does not read a px value under rem', () => {
      save('old-rem', { size: 300, collapsed: false })

      expect(useResizable('old-rem', { storage: 'local', unit: 'rem', defaultSize: 15 }).size.value).toBe(15)
    })

    it('keeps the collapsed flag of a value saved under another unit', () => {
      save('old-collapsed', { size: 300, collapsed: true })

      const r = useResizable('old-collapsed', { storage: 'local', unit: 'rem', defaultSize: 15, collapsible: true, collapsedSize: 4 })

      // The flag has no unit; the size is the collapsed one, not the saved 300.
      expect(r.isCollapsed.value).toBe(true)
      expect(r.size.value).toBe(4)
    })

    it('does not read a rem value under px or %', () => {
      save('saved-rem', { size: 20, collapsed: false, unit: 'rem' })

      expect(useResizable('saved-rem', { storage: 'local', unit: 'rem', defaultSize: 15 }).size.value).toBe(20)
      expect(useResizable('saved-rem', { storage: 'local', unit: 'px', defaultSize: 240 }).size.value).toBe(240)
      expect(useResizable('saved-rem', { storage: 'local', unit: '%', defaultSize: 15 }).size.value).toBe(15)
    })

    it('saves the unit with the size', async () => {
      const r = useResizable('save-unit', { storage: 'local', unit: 'rem', minSize: 0, maxSize: 100 })
      r.el.value = mockEl(160, 1000)
      const root = document.documentElement.style.fontSize
      document.documentElement.style.fontSize = '16px'
      r.onMouseDown(mouseEvent(0))
      document.dispatchEvent(new MouseEvent('mousemove', { clientX: 160 }))
      document.dispatchEvent(new MouseEvent('mouseup'))
      document.documentElement.style.fontSize = root
      await nextTick()

      expect(r.size.value).toBe(20)
      expect(JSON.parse(localStorage.getItem('save-unit')!)).toMatchObject({ size: 20, unit: 'rem' })
    })

    it('reads a cookie saved without a unit as px and ignores it under rem', async () => {
      // Nuxt caches the parsed `document.cookie` until the next microtask.
      await nextTick()
      document.cookie = `cookie-probe=${encodeURIComponent(JSON.stringify({ size: 1, collapsed: false }))}; path=/`
      // The Vue build's `useCookie` is a stub that never reads `document.cookie`.
      const realCookies = useResizable('cookie-probe', { unit: 'px', defaultSize: 0 }).size.value === 1
      if (!realCookies) {
        return
      }

      await nextTick()
      document.cookie = `old-cookie=${encodeURIComponent(JSON.stringify({ size: 300, collapsed: false }))}; path=/`
      await nextTick()

      expect(useResizable('old-cookie', { unit: 'px', defaultSize: 240 }).size.value).toBe(300)
      expect(useResizable('old-cookie', { unit: 'rem', defaultSize: 15 }).size.value).toBe(15)
    })
  })
})
