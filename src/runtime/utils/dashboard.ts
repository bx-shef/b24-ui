import type { Ref } from 'vue'
import { createContext } from 'reka-ui'
import type { UseResizableProps, ResizableSizeDefaults } from '../composables/useResizable'

export interface DashboardContext extends Pick<UseResizableProps, 'storage' | 'storageKey' | 'storageOptions' | 'persistent' | 'unit'> {
  sidebarOpen?: Ref<boolean>
  sidebarCollapsed?: Ref<boolean>
  toggleSearch?: () => void
  toggleSidebar?: () => void
  collapseSidebar?: (collapsed: boolean) => void
}

/**
 * The `DashboardGroup` context pair: `provideDashboardContext` is called by
 * `DashboardGroup`, `useDashboard` reads it from `DashboardSidebar`,
 * `DashboardPanel`, `DashboardResizeHandle` and the search toggle.
 *
 * `useDashboard` throws when there is no `DashboardGroup` above — unlike the
 * theme context, which falls back. A dashboard part outside its group has no
 * sensible default to render: it does not know its own storage key, its
 * sidebar state, or which unit its neighbours size themselves in.
 */
export const [useDashboard, provideDashboardContext] = createContext<DashboardContext>('DashboardGroup')

/**
 * Default sizes of the sidebar in each unit of `DashboardGroup` (bx-shef/b24-ui#256).
 * `rem` is the px set divided by 16; `%` is the nuxt/ui set — a percent has no
 * px equivalent until the window width is known.
 */
export const dashboardSidebarSizes: ResizableSizeDefaults = {
  'px': { minSize: 200, maxSize: 250, defaultSize: 240, collapsedSize: 66 },
  'rem': { minSize: 12.5, maxSize: 15.625, defaultSize: 15, collapsedSize: 4.125 },
  '%': { minSize: 10, maxSize: 20, defaultSize: 15, collapsedSize: 0 }
}

/**
 * Default sizes of the panel in each unit of `DashboardGroup` (bx-shef/b24-ui#256).
 * `maxSize` and `defaultSize` are not set: no limit, and the panel fills the space left.
 */
export const dashboardPanelSizes: ResizableSizeDefaults = {
  'px': { minSize: 200 },
  'rem': { minSize: 12.5 },
  '%': { minSize: 15 }
}
