<script setup lang="ts">
const searchTerm = ref('')

const { data: users, status, execute } = await useLazyFetch('https://jsonplaceholder.typicode.com/users', {
  key: 'drawer-command-palette-users',
  query: { q: searchTerm },
  transform: (data: { id: number, name: string, email: string }[]) => {
    return data?.map(user => ({ id: user.id, label: user.name, suffix: user.email, avatar: { src: `https://i.pravatar.cc/120?img=${user.id}`, loading: 'lazy' as const } })) || []
  },
  immediate: false
})

const groups = computed(() => [{
  id: 'users',
  label: searchTerm.value ? `Пользователи по запросу «${searchTerm.value}»...` : 'Пользователи',
  items: users.value || [],
  ignoreFilter: true
}])

function onOpen(open: boolean) {
  if (open && !users.value?.length) {
    execute()
  }
}
</script>

<template>
  <B24Drawer title="Поиск пользователей" @update:open="onOpen">
    <B24Button
      label="Найдите пользователей..."
      icon="i-bx24-outline-person-search"
      use-dropdown
      :b24ui="{ trailingIcon: 'rotate-180' }"
    />

    <template #content>
      <B24CommandPalette
        v-model:search-term="searchTerm"
        :loading="status === 'pending'"
        :groups="groups"
        placeholder="Найдите пользователей..."
        class="h-80"
      />
    </template>
  </B24Drawer>
</template>
