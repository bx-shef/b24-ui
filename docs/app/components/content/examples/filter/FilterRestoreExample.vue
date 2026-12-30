<script setup lang="ts">
import { onMounted, ref } from 'vue'
import type { FilterSnapshot } from '@bxshefby/b24ui-nuxt'
import { createFilterStorage, createFilterSnapshot, resolveFilterView } from '@bxshefby/b24ui-nuxt/utils'

const defaults: FilterSnapshot = { applied: { logic: 'and', conditions: [] }, visibleFields: [], summary: { tokens: [] } }
const current = ref(defaults)
const scope = { memberId: 'demo', install: 'docs', user: 'guest', context: 'list', dataset: 'orders', revision: '1' }
const id = 'restore'
const status = ref('')
const busy = ref(false)

async function run(action: 'save' | 'load' | 'clear') {
  busy.value = true
  try {
    const { view } = createFilterStorage(localStorage)
    if (action === 'save') {
      const { search, applied, visibleFields } = current.value
      await view.save(scope, id, { snapshot: { search, applied, visibleFields }, pageSize: 20, sorting: [] })
      status.value = 'Сохранено'
    } else if (action === 'clear') {
      await view.clear(scope, id)
      current.value = defaults
      status.value = 'Удалено'
    } else {
      const saved = await view.load(scope, id)
      const resolved = await resolveFilterView({
        load: async () => saved,
        defaults: { snapshot: defaults, pageSize: 20, sorting: [] }
      })
      current.value = createFilterSnapshot(resolved.snapshot, [])
      status.value = saved ? 'Загружено' : 'Нет записи'
    }
  } catch {
    status.value = 'Проверьте доступ к хранилищу и формат записи'
  } finally {
    busy.value = false
  }
}
function apply(value: FilterSnapshot) {
  current.value = value
  void run('save')
}
onMounted(() => run('load'))
</script>

<template>
  <div class="w-full min-w-0 space-y-3">
    <B24FilterPanel :loading="busy" :model-value="current" :defaults="defaults" :fields="[]" @apply="apply" />
    <div class="flex flex-wrap gap-2">
      <B24Button label="Удалить запись" :disabled="busy" @click="run('clear')" />
    </div>
    <p role="status">{{ status }} · {{ current.search || 'все' }}</p>
  </div>
</template>
