<script setup lang="ts">
import type { ContentNavigationItem } from '@nuxt/content'
import { watchDebounced } from '@vueuse/core'
import { withSearchMorphology } from '@bxshefby/b24ui-nuxt/utils/content-search'
import { MCP_PAGE, searchEmptyAction } from '~~/shared/usability'

defineProps<{
  navigation?: ContentNavigationItem[]
}>()

const { status, search: searchIndex, init } = useSearchCollection('docs', {
  immediate: false,
  ignoredTags: ['style', 'pre']
})
// The index matches every word as a prefix of the exact typed form, so Russian
// queries of several words found nothing (#271): stems, `ё`, partial matches.
const search = withSearchMorphology(searchIndex)

const { links, groups, searchTerm } = useSearch()
const { open } = useContentSearch()
const { track } = useAnalytics()
const { enabled: chatEnabled, open: chatOpen } = useChat()

const emptyAction = computed(() => searchEmptyAction(chatEnabled.value))

function askFromEmpty() {
  track('AI Chat Opened', { source: 'search-empty', hasSearchTerm: !!searchTerm.value })
  open.value = false
  chatOpen.value = true
}

const fuse = {
  resultLimit: 20,
  fuseOptions: {
    useTokenSearch: false,
    threshold: 0
  }
}

const searchMatch = '[&>mark]:bg-(--ui-color-accent-soft-blue-1) [&>mark]:text-(--b24ui-typography-label-color)'
const searchUi = {
  modal: 'shadow-xl',
  itemLabelBase: searchMatch,
  itemLabelSuffix: searchMatch,
  itemDescription: `mt-0.5 leading-snug ${searchMatch}`
}

// The index is the SQLite wasm and the whole docs dump, about 850 KB: it
// loads on the first open, not on every page view. The modal mounts on that
// open too and stays mounted from then on, so the search keeps its state.
const opened = ref(false)
watch(open, (value) => {
  if (!value) return

  opened.value = true
  if (status.value === 'idle') {
    init()
  }
}, { immediate: true })

watchDebounced(searchTerm, (term) => {
  if (term) {
    track('Search Performed', { length: Array.from(term).length })
  }
}, { debounce: 500 })
</script>

<template>
  <B24ContentSearch
    v-model:search-term="searchTerm"
    :links="links"
    :groups="groups"
    :navigation="navigation"
    :search="search"
    :search-status="status"
    :color-mode="false"
    :fuse="fuse"
    :b24ui="searchUi"
    :transition="false"
    :unmount-on-hide="!opened"
  >
    <template #empty="{ searchTerm: term }">
      <div class="flex flex-col items-center gap-3 px-4 py-6 text-center">
        <p class="text-(length:--ui-font-size-sm) text-muted m-0">
          {{ term ? `По запросу «${term}» ничего не найдено.` : 'Ничего не найдено.' }}
        </p>
        <B24Button
          v-if="emptyAction === 'chat'"
          label="Спросить AI"
          color="air-selection"
          size="sm"
          @click="askFromEmpty"
        />
        <B24Button
          v-else
          label="Подключить MCP для Claude и Cursor"
          :to="MCP_PAGE"
          color="air-secondary-no-accent"
          size="sm"
          @click="open = false"
        />
      </div>
    </template>
  </B24ContentSearch>
</template>
