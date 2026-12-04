import { ref, computed, unref, isRef, watch } from 'vue'
import type { Ref } from 'vue'
import { useStorage } from '@vueuse/core'
import { useCookie } from '#imports'
import { useLocale } from './useLocale'

export type UseResizableProps = {
  /**
   * The id of the panel.
   * @defaultValue useId()
   */
  id?: string
  /**
   * The side to render the panel on.
   * @defaultValue 'left'
   */
  side?: 'left' | 'right'
  /**
   * The minimum size of the panel.
   * @defaultValue 0
   */
  minSize?: number
  /**
   * The maximum size of the panel.
   * @defaultValue 100 with `unit: '%'`, no limit with `'px'` and `'rem'`
   */
  maxSize?: number
  /**
   * The default size of the panel.
   * @defaultValue 0
   */
  defaultSize?: number
  /**
   * Whether to allow the user to resize the panel.
   * @defaultValue true
   */
  resizable?: boolean
  /**
   * Whether to allow the user to collapse the panel.
   * `collapse()` and `isCollapsed` do nothing while this is off.
   * @defaultValue false
   */
  collapsible?: boolean
  /**
   * The size of the panel when collapsed.
   * @defaultValue 0
   */
  collapsedSize?: number
  /**
   * The storage to use for the size.
   * @defaultValue 'cookie'
   */
  storage?: 'cookie' | 'local'
  /**
   * Unique id used to auto-save size.
   * @defaultValue 'dashboard'
   */
  storageKey?: string
  /**
   * Options to pass to the underlying storage (`useCookie` or `useStorage`).
   */
  storageOptions?: Record<string, any>
  /**
   * Whether to persist the size in the storage.
   * @defaultValue true
   */
  persistent?: boolean
  /**
   * The unit to use for size values.
   * @defaultValue 'px'
   */
  unit?: '%' | 'rem' | 'px'
}

/** The unit a panel size is measured in. */
export type ResizableUnit = NonNullable<UseResizableProps['unit']>

/**
 * Default sizes of a dashboard panel, one set per unit.
 */
export type ResizableSizeDefaults = Record<ResizableUnit, Pick<UseResizableProps, 'minSize' | 'maxSize' | 'defaultSize' | 'collapsedSize'>>

/**
 * Picks the default sizes for `unit` and lays the explicitly set values over them.
 *
 * A number means a different width in `px`, `rem` and `%` — `66` is an icon rail in
 * pixels and four screens in rem — so a component cannot have one default for all
 * three: `DashboardSidebar` and `DashboardPanel` keep a set per unit (bx-shef/b24-ui#256).
 * `undefined` in `sizes` is "not set", not a value: it never hides a default.
 *
 * @param defaults Default sizes per unit.
 * @param unit The unit of the dashboard group; `'px'` when not given.
 * @param sizes Sizes set by the caller (props), `undefined` for unset ones.
 * @returns The sizes in `unit`.
 */
export function resolveResizableSizes(defaults: ResizableSizeDefaults, unit: ResizableUnit | undefined, sizes: Pick<UseResizableProps, 'minSize' | 'maxSize' | 'defaultSize' | 'collapsedSize'>): Pick<UseResizableProps, 'minSize' | 'maxSize' | 'defaultSize' | 'collapsedSize'> {
  return { ...defaults[unit ?? 'px'], ...definedOnly(sizes) }
}

function definedOnly<T extends object>(value: T): Partial<T> {
  return Object.fromEntries(Object.entries(value).filter(([, v]) => v !== undefined)) as Partial<T>
}

export type UseResizableReturn = {
  el: Ref<HTMLElement | null>
  size: Ref<number>
  isDragging: Ref<boolean>
  isCollapsed: Ref<boolean>
  onMouseDown: (e: MouseEvent) => void
  onTouchStart: (e: TouchEvent) => void
  onDoubleClick: (e: MouseEvent) => void
  collapse: (value?: boolean) => void
}

/**
 * Drag-to-resize for the dashboard panels, with the size remembered per `key`.
 *
 * Sizes are in `options.unit`, which defaults to `'px'` here and in
 * `DashboardGroup` alike — a panel keeps its width when the window changes,
 * not its proportion. Pass `'%'` for proportional panels, or `'rem'` to have
 * the panel follow the root font size. The stored value survives a reload — which is why `key` has to be stable and distinct:
 * two panels sharing one key share one width. The unit is stored next to the size: a
 * size saved under another unit is not read (the panel starts from `defaultSize`), and
 * a value saved without a unit — before bx-shef/b24-ui#256 — counts as `'px'`.
 *
 * @param key Storage key for the remembered size. Stable and unique per panel.
 * @param options Panel geometry — `side`, `minSize`, `maxSize`, `defaultSize`,
 *   `collapsible`, `collapsedSize`, and `unit` (`'px'` by default, also `'%'`
 *   and `'rem'`). A ref is re-read when it changes.
 * @param context Externally-owned state.
 * @param context.collapsed Two-way collapsed state, when the caller owns it.
 * @returns `el` to bind, the live `size`, `isDragging` / `isCollapsed`, the
 *   `onMouseDown` / `onTouchStart` / `onDoubleClick` handlers for the handle,
 *   and `collapse()`.
 */
export function useResizable(key: string, options: Ref<UseResizableProps> | UseResizableProps = {}, { collapsed = ref(false) }: { collapsed?: Ref<boolean> } = {}): UseResizableReturn {
  const el = ref<HTMLElement | null>(null)
  const opts = computed(() => {
    // `undefined` is "not set": an unset prop spread over the defaults must not erase them.
    const given = definedOnly(unref(options))
    const unit = given.unit ?? 'px'
    return {
      side: 'left',
      minSize: 0,
      // 100 is "the whole parent" only in percent; in px and rem it would be a 100px / 100rem cap.
      maxSize: unit === '%' ? 100 : Number.POSITIVE_INFINITY,
      defaultSize: 0,
      storage: 'cookie',
      persistent: true,
      collapsible: false,
      collapsedSize: 0,
      resizable: true,
      ...given,
      unit
    }
  })

  const { dir } = useLocale()

  type StorageType = {
    size: number
    collapsed: boolean
    /** The unit `size` was saved in; absent in values saved before bx-shef/b24-ui#256 — those are px. */
    unit?: ResizableUnit
  }

  const defaultStorageValue: StorageType = {
    size: opts.value.defaultSize,
    collapsed: unref(collapsed) ?? false,
    unit: opts.value.unit
  }

  const storageData = (opts.value.persistent && (opts.value.resizable || opts.value.collapsible))
    ? opts.value.storage === 'cookie'
      ? useCookie<StorageType>(key, { ...opts.value.storageOptions, default: () => defaultStorageValue })
      : useStorage<StorageType>(key, defaultStorageValue, undefined, opts.value.storageOptions)
    : ref(defaultStorageValue)

  // A persisted `null` (corrupted cookie/localStorage or cookie removed at runtime) bypasses
  // the storage defaults and would crash every access, so guard reads and heal on write (#6517).
  const writeStorage = (patch: Partial<StorageType>) => {
    if (storageData.value) {
      Object.assign(storageData.value, patch)
    } else {
      storageData.value = { ...defaultStorageValue, size: opts.value.defaultSize, unit: opts.value.unit, ...patch }
    }
  }

  // A size saved under another unit means another width (`240` px is fifteen rem screens),
  // so it is not read: the panel starts from `defaultSize` and the next resize saves it anew.
  const storedSize = (): number | undefined => {
    const data = storageData.value
    if (!data || typeof data.size !== 'number' || !Number.isFinite(data.size)) {
      return undefined
    }
    return (data.unit ?? 'px') === opts.value.unit ? data.size : undefined
  }

  const isCollapsed = computed({
    get: () => storageData.value?.collapsed ?? defaultStorageValue.collapsed,
    set: (value: boolean) => {
      if (!opts.value.collapsible) {
        return
      }

      if (isRef(collapsed)) {
        collapsed.value = value
      }
      writeStorage({ collapsed: value })
    }
  })

  const previousSize = ref(opts.value.defaultSize)

  const size = computed({
    get: () => storedSize() ?? opts.value.defaultSize,
    set: (value) => {
      writeStorage({ size: value, unit: opts.value.unit })
    }
  })

  const currentSize = computed(() => isCollapsed.value ? opts.value.collapsedSize : size.value)

  const isDragging = ref(false)

  // Read once per drag: `getComputedStyle` on every pointer move forces a style recalc.
  const getRootFontSize = () => opts.value.unit === 'rem' ? Number.parseFloat(getComputedStyle(document.documentElement).fontSize) : 1

  const resize = (clientX: number, initialPos: number, initialSize: number, rootFontSize: number): void => {
    if (!el.value || !opts.value.resizable) {
      return
    }

    const parentSize = el.value.parentElement?.offsetWidth || 1
    const isRtl = dir.value === 'rtl'

    // In RTL mode, we need to invert the delta calculation
    let delta: number
    if (isRtl) {
      delta = opts.value.side === 'left' ? initialPos - clientX : clientX - initialPos
    } else {
      delta = opts.value.side === 'left' ? clientX - initialPos : initialPos - clientX
    }

    const newSize = initialSize + delta

    // Calculate size based on the selected unit
    let newValue: number
    if (opts.value.unit === 'rem') {
      // Convert pixels to rem
      newValue = newSize / rootFontSize
    } else if (opts.value.unit === 'px') {
      // Use pixel value directly
      newValue = newSize
    } else {
      // Default percentage calculation
      newValue = (newSize / parentSize) * 100
    }

    // Auto collapse when dragging near collapsedSize
    if (opts.value.collapsible && newValue < (opts.value.collapsedSize + 4)) {
      collapse(true)
      return
    } else if (isCollapsed.value) {
      collapse(false)
    }

    size.value = Math.min(opts.value.maxSize, Math.max(opts.value.minSize, newValue))
  }

  const onMouseDown = (e: MouseEvent) => {
    if (!el.value || !opts.value.resizable) {
      return
    }

    e.preventDefault()
    e.stopPropagation()

    const elWidth = el.value.getBoundingClientRect().width
    if (!elWidth) {
      return
    }

    const initialX = e.clientX
    const initialWidth = elWidth
    const rootFontSize = getRootFontSize()

    isDragging.value = true

    const handleMouseMove = (e: MouseEvent) => {
      resize(e.clientX, initialX, initialWidth, rootFontSize)
    }

    const handleMouseUp = () => {
      isDragging.value = false
      document.removeEventListener('mousemove', handleMouseMove)
      document.removeEventListener('mouseup', handleMouseUp)
    }

    document.addEventListener('mousemove', handleMouseMove)
    document.addEventListener('mouseup', handleMouseUp)
  }

  const onTouchStart = (e: TouchEvent) => {
    if (!el.value || !opts.value.resizable || !e.touches[0]) {
      return
    }

    e.preventDefault()
    e.stopPropagation()

    const elWidth = el.value.getBoundingClientRect().width
    if (!elWidth) {
      return
    }

    const initialX = e.touches[0].clientX
    const initialWidth = elWidth
    const rootFontSize = getRootFontSize()

    isDragging.value = true

    const handleTouchMove = (e: TouchEvent) => {
      if (e.touches[0]) {
        resize(e.touches[0].clientX, initialX, initialWidth, rootFontSize)
      }
    }

    const handleTouchEnd = () => {
      isDragging.value = false
      document.removeEventListener('touchmove', handleTouchMove)
      document.removeEventListener('touchend', handleTouchEnd)
      document.removeEventListener('touchcancel', handleTouchEnd)
    }

    document.addEventListener('touchmove', handleTouchMove, { passive: false })
    document.addEventListener('touchend', handleTouchEnd)
    document.addEventListener('touchcancel', handleTouchEnd)
  }

  const onDoubleClick = (e: MouseEvent) => {
    if (!el.value || !opts.value.resizable) {
      return
    }

    e.preventDefault()
    e.stopPropagation()

    if (isCollapsed.value) {
      collapse(false)
    }

    size.value = opts.value.defaultSize
  }

  const collapse = (value?: boolean) => {
    if (!opts.value.collapsible) {
      return
    }

    const newCollapsed = value ?? !isCollapsed.value
    if (newCollapsed && !isCollapsed.value) {
      previousSize.value = size.value
    } else if (!newCollapsed && isCollapsed.value) {
      size.value = previousSize.value
    }

    isCollapsed.value = newCollapsed
  }

  // Initial sync of storage value to external collapsed ref
  if (isRef(collapsed) && storageData.value?.collapsed) {
    collapsed.value = storageData.value.collapsed
  }

  // Watch for changes in the external collapsed ref
  if (isRef(collapsed)) {
    watch(collapsed, (value) => {
      if (!opts.value.collapsible) {
        return
      }

      if (storageData.value?.collapsed !== value) {
        isCollapsed.value = value
      }
    })
  }

  return {
    el,
    size: currentSize,
    isDragging,
    isCollapsed,
    onMouseDown,
    onTouchStart,
    onDoubleClick,
    collapse
  }
}
