<script setup lang="ts">
import type { ContentNavigationItem } from '@nuxt/content'
import { withTrailingSlash } from 'ufo'

const navigation = inject<Ref<ContentNavigationItem[]>>('navigation')

// The docs site serves every page with a trailing slash (`useNavigation` adds it in place,
// on the client only); copying the tree with the slash keeps SSR and hydration in step.
const withSlash = (items: ContentNavigationItem[] = []): ContentNavigationItem[] => items.map(item => ({
  ...item,
  path: withTrailingSlash(item.path),
  children: item.children && withSlash(item.children)
}))

const links = computed(() => withSlash(navigation?.value))
</script>

<template>
  <B24ContentNavigation :navigation="links" highlight />
</template>
