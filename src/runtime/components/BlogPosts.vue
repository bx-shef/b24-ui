<!-- eslint-disable vue/block-tag-newline -->
<script lang="ts">
import type { VNode } from 'vue'
import type { AppConfig } from '@nuxt/schema'
import theme from '#build/b24ui/blog-posts'
import type { BlogPostProps, BlogPostSlots } from './BlogPost.vue'
import type { ComponentConfig } from '../types/tv'

type BlogPosts = ComponentConfig<typeof theme, AppConfig, 'blogPosts'>

export interface BlogPostsProps<T extends BlogPostProps = BlogPostProps> {
  /**
   * The element or component this component should render as.
   * @defaultValue 'div'
   */
  as?: any
  posts?: T[]
  /**
   * The orientation of the blog posts.
   * @defaultValue 'horizontal'
   */
  orientation?: BlogPosts['variants']['orientation']
  class?: any
  b24ui?: { root?: any, base?: any }
}

type ExtendSlotWithPost<T extends BlogPostProps, K extends keyof BlogPostSlots>
  = Required<BlogPostSlots>[K] extends (props: infer P) => VNode[]
    ? (props: P & { post: T }) => VNode[]
    : Required<BlogPostSlots>[K]

export type BlogPostsSlots<T extends BlogPostProps = BlogPostProps> = {
  [K in keyof BlogPostSlots]?: ExtendSlotWithPost<T, K>
} & {
  default?(props?: {}): VNode[]
}

</script>

<script setup lang="ts" generic="T extends BlogPostProps">
import { computed } from 'vue'
import { Primitive } from 'reka-ui'
import { useAppConfig } from '#imports'
import { omit } from '../utils'
import { layoutTheme } from '../utils/layoutTheme'
import { tv } from '../utils/tv'
import { useComponentProps, useComponentTheme } from '../composables/useComponentProps'
import B24BlogPost from './BlogPost.vue'

const _props = withDefaults(defineProps<BlogPostsProps>(), {
  orientation: 'horizontal'
})
const slots = defineSlots<BlogPostsSlots<T>>()

const props = useComponentProps<BlogPostsProps>('blogPosts', _props, theme)

const getProxySlots = () => omit(slots, ['default'])

const componentTheme = useComponentTheme(() => theme)
const appConfig = useAppConfig() as BlogPosts['AppConfig']

// eslint-disable-next-line vue/no-dupe-keys
const b24ui = computed(() => tv(componentTheme.value, layoutTheme(appConfig.b24ui?.blogPosts)))
</script>

<template>
  <Primitive :as="props.as" :data-orientation="props.orientation" :class="b24ui().root({ orientation: props.orientation, class: [props.b24ui?.root ?? props.b24ui?.base, props.class] })">
    <slot>
      <B24BlogPost
        v-for="(post, index) in props.posts"
        :key="index"
        :orientation="props.orientation === 'vertical' ? 'horizontal' : 'vertical'"
        v-bind="post"
      >
        <template v-for="(_, name) in getProxySlots()" #[name]="slotData">
          <slot :name="name" v-bind="(slotData as any)" :post="post" />
        </template>
      </B24BlogPost>
    </slot>
  </Primitive>
</template>
