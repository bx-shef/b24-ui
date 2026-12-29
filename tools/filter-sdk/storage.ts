import type { FilterScope } from '../../src/runtime/types/filter'
import { createFilterStorage } from '../../src/runtime/utils/filterStorage'
import { createPresetStore, presetKey } from '../../src/runtime/utils/presetStore'
import { userSetting } from './provider.mjs'

type Options = Omit<Parameters<typeof createPresetStore>[0], 'storage' | 'filterId'> & { filterId: string }

/** Bind one initialized frame to one filter. Recreate when the authenticated scope changes. */
export function createFrameStores(client: Parameters<typeof userSetting>[0], options: Options) {
  const { filterId } = options
  const scope = { ...options.scope }
  const cleared = JSON.stringify({ cleared: true, version: 1 })
  const namespace = presetKey({ ...scope, kind: 'personal' }, filterId)
  function authorize(owner: FilterScope, id: string) {
    if (owner.revision !== scope.revision || id !== filterId
      || presetKey({ ...owner, kind: 'personal' }, id) !== namespace) throw new Error('forbidden')
  }

  function bind<T>(store: {
    load: (owner: FilterScope, id: string) => Promise<T | null>
    save: (owner: FilterScope, id: string, value: T) => Promise<void>
    clear: (owner: FilterScope, id: string) => Promise<void>
  }) {
    return {
      async load(owner: FilterScope, id: string) {
        authorize(owner, id)
        return store.load(scope, filterId)
      },
      async save(owner: FilterScope, id: string, value: T) {
        authorize(owner, id)
        return store.save(scope, filterId, value)
      },
      async clear(owner: FilterScope, id: string) {
        authorize(owner, id)
        return store.clear(scope, filterId)
      }
    }
  }

  // A stable option name lets a newer schema detect an older selection even
  // though the SDK cannot enumerate keys. The opaque key includes the revision.
  function state(kind: 'layout' | 'view') {
    const option = userSetting(client, kind + '.' + namespace)
    return createFilterStorage({
      async getItem(key: string) {
        const raw = option.read()
        if (raw === undefined || raw === cleared) return null
        const record = JSON.parse(raw)
        if (record?.key !== key) throw new Error('schema-changed')
        if (typeof record.value !== 'string') throw new Error('invalid')
        return record.value
      },
      setItem: (key: string, value: string) => option.write(JSON.stringify({ key, value })),
      removeItem: () => option.write(cleared)
    })
  }
  const presets = createPresetStore({
    ...options,
    scope,
    storage: {
      getItem: key => userSetting(client, key).read() ?? null,
      setItem: (key, value) => userSetting(client, key).write(value)
    }
  })
  return { layout: bind(state('layout').layout), view: bind(state('view').view), presets }
}
