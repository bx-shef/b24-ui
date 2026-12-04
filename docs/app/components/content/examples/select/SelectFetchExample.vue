<script setup lang="ts">
import type { AvatarProps } from '@bxshefby/b24ui-nuxt'

const { data: users, status, execute } = await useLazyFetch('https://jsonplaceholder.typicode.com/users', {
  key: 'typicode-users',
  transform: (data: { id: number, name: string }[]) => {
    return data?.map(user => ({
      label: user.name,
      value: String(user.id),
      avatar: { src: `https://i.pravatar.cc/120?img=${user.id}`, loading: 'lazy' as const }
    }))
  },
  immediate: false
})

function onOpen() {
  if (!users.value?.length) {
    execute()
  }
}
</script>

<template>
  <B24Select
    :items="users"
    :loading="status === 'pending'"
    icon="i-bx24-common-b24-user"
    trailing-icon="i-bx24-actions-expand-1"
    placeholder="Выберите пользователя"
    value-key="value"
    class="w-48"
    @update:open="onOpen"
  >
    <template #leading="{ item, b24ui }">
      <B24Avatar
        v-if="item"
        v-bind="item.avatar"
        :size="(b24ui.leadingAvatarSize() as AvatarProps['size'])"
        :class="b24ui.leadingAvatar()"
      />
    </template>
  </B24Select>
</template>
