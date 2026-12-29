<script setup lang="ts">
import { nextTick, ref } from 'vue'
import type { FilterPreset, FilterSnapshot, PresetScope } from '@bxshefby/b24ui-nuxt'

const scope: PresetScope = { memberId: 'demo', install: 'docs', user: 'guest', context: 'list', dataset: 'orders', revision: '1', kind: 'personal' }
const draft = ref<FilterSnapshot>({ applied: { logic: 'and', conditions: [] }, visibleFields: [], summary: { tokens: [] } })
const items = ref<FilterPreset[]>([])
const busy = ref(false)
function select(item?: FilterPreset) {
  draft.value = {
    applied: { logic: 'and', conditions: item ? [item.applied] : [] },
    presetId: item?.id, visibleFields: [], summary: { tokens: [] }
  }
}
async function commit(next: FilterPreset[]) {
  busy.value = true
  await nextTick()
  items.value = next
  select(next.find(item => item.id === draft.value.presetId))
  busy.value = false
}
function save(item: FilterPreset, revision: number) {
  const next = items.value.filter(row => row.id !== item.id)
  if (item.isDefault) next.forEach(row => row.isDefault = row.pinned = false)
  void commit([...next, { ...item, revision: revision + 1 }])
}
function move(item: FilterPreset, index: number) {
  const next = items.value.filter(row => row.id !== item.id)
  next.splice(index, 0, item)
  void commit(next)
}
function restore() {
  void commit(items.value.map(item => ({ ...item, pinned: false, isDefault: false })).sort((a, b) => a.name.localeCompare(b.name)))
}
</script>

<template>
  <div class="w-full min-w-0 space-y-3">
    <B24PresetList
      :scope="scope"
      :items="items"
      :draft="draft"
      :persisted-preset="items.find(item => item.id === draft.presetId)"
      :loading="busy"
      @select="select"
      @save="save"
      @remove="(item: FilterPreset) => commit(items.filter(row => row.id !== item.id))"
      @move="move"
      @restore="restore"
    />
  </div>
</template>
