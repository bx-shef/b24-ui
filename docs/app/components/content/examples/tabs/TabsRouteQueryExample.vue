<script setup lang="ts">
import type { TabsItem } from '@bxshefby/b24ui-nuxt'

const route = useRoute()
const router = useRouter()

const items: TabsItem[] = [
  {
    label: 'Аккаунт',
    icon: 'i-bx24-common-b24-user',
    value: 'account'
  },
  {
    label: 'Пароль',
    icon: 'i-bx24-main-shield-2-contour',
    value: 'password'
  }
]

const active = computed({
  get() {
    return (route.query.tab as string) || 'account'
  },
  set(tab) {
    // Хеш указан здесь, чтобы страница не прокручивалась наверх
    router.push({
      path: '/b24ui/docs/components/tabs',
      query: { tab },
      hash: '#with-route-query'
    })
  }
})
</script>

<template>
  <B24Tabs v-model="active" :content="false" :items="items" class="w-full" />
</template>
