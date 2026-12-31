<script lang="ts">
import type { VNode } from 'vue'
import type { AppConfig } from '@nuxt/schema'
import theme from '#build/b24ui/blog-post'
import type { BadgeProps } from './Badge.vue'
import type { LinkProps } from './Link.vue'
import type { UserProps } from './User.vue'
import type { ImgHTMLAttributes } from '../types/html'
import type { ComponentConfig } from '../types/tv'

type BlogPost = ComponentConfig<typeof theme, AppConfig, 'blogPost'>

export interface BlogPostProps {
  /**
   * The element or component this component should render as.
   * @defaultValue 'article'
   */
  as?: any | { root?: any, title?: any }
  title?: string
  description?: string
  /** The date of the blog post. Can be a string or a Date object. */
  date?: string | Date
  /**
   * Display a badge on the blog post.
   * Can be a string or an object.
   * `{ color: 'air-tertiary' }`{lang="ts-type"}
   */
  badge?: string | BadgeProps
  /** The authors of the blog post. */
  authors?: UserProps[]
  /** The image of the blog post. Can be a string or an object. */
  image?: string | (Partial<ImgHTMLAttributes> & { [key: string]: any })
  /**
   * The orientation of the blog post.
   * @defaultValue 'vertical'
   */
  orientation?: BlogPost['variants']['orientation']
  /**
   * @defaultValue 'outline'
   */
  variant?: BlogPost['variants']['variant']
  to?: LinkProps['to']
  target?: LinkProps['target']
  onClick?: (event: MouseEvent) => void
  class?: any
  b24ui?: BlogPost['slots']
}

export interface BlogPostSlots {
  date?(props?: {}): VNode[]
  badge?(props?: {}): VNode[]
  title?(props?: {}): VNode[]
  description?(props?: {}): VNode[]
  authors?(props: { b24ui: BlogPost['b24ui'] }): VNode[]
  header?(props: { b24ui: BlogPost['b24ui'] }): VNode[]
  body?(props?: {}): VNode[]
  footer?(props?: {}): VNode[]
}
</script>

<script setup lang="ts">
import { computed } from 'vue'
import { Primitive, useDateFormatter } from 'reka-ui'
import { useAppConfig } from '#imports'
import { useLocale } from '../composables/useLocale'
import { useComponentProps, useComponentTheme } from '../composables/useComponentProps'
import { usePrefix } from '../composables/usePrefix'
import ImageComponent from '#build/b24ui-image-component'
import { getSlotChildrenText, resolveAs } from '../utils'
import { tv } from '../utils/tv'
import B24Link from './Link.vue'
import B24Badge from './Badge.vue'
import B24Avatar from './Avatar.vue'
import B24AvatarGroup from './AvatarGroup.vue'
import B24User from './User.vue'

defineOptions({ inheritAttrs: false })

const _props = withDefaults(defineProps<BlogPostProps>(), {
  orientation: 'vertical'
})
const slots = defineSlots<BlogPostSlots>()

const props = useComponentProps('blogPost', _props, theme)

const { locale } = useLocale()
const componentTheme = useComponentTheme(() => theme)
const appConfig = useAppConfig() as BlogPost['AppConfig']
// The locale `code` here is Bitrix24's (`br`, `la`, `sc` …), not a BCP 47 tag;
// `Intl` needs the locale's `locale` (`pt-BR`, `es`, `zh-CN` …).
const formatter = useDateFormatter(locale.value.locale || locale.value.code)
const prefix = usePrefix()

// eslint-disable-next-line vue/no-dupe-keys
const as = computed(() => resolveAs(props.as, { root: 'article', title: 'h2' }))

// eslint-disable-next-line vue/no-dupe-keys
const b24ui = computed(() => tv(componentTheme.value, appConfig.b24ui?.blogPost)({
  orientation: props.orientation,
  variant: props.variant,
  image: !!props.image,
  to: !!props.to || !!props.onClick
}))

// eslint-disable-next-line vue/no-dupe-keys
const date = computed(() => {
  if (!props.date) {
    return
  }

  try {
    return formatter.custom(new Date(props.date), { dateStyle: 'medium', timeZone: 'UTC' })
  } catch {
    return props.date
  }
})
const datetime = computed(() => {
  if (!props.date) {
    return
  }

  try {
    return new Date(props.date)?.toISOString()
  } catch {
    return undefined
  }
})
const ariaLabel = computed(() => {
  const slotText = slots.title && getSlotChildrenText(slots.title())
  return (slotText || props.title || 'Post link').trim()
})
</script>

<template>
  <Primitive
    :as="as.root"
    v-bind="!props.to ? $attrs : {}"
    :data-orientation="props.orientation"
    :data-slot="($attrs['data-slot'] as string | undefined) ?? 'root'"
    :class="b24ui.root({ class: [props.b24ui?.root, props.class] })"
    @click="props.onClick"
  >
    <B24Link
      v-if="props.to"
      :aria-label="ariaLabel"
      v-bind="{ 'to': props.to, 'target': props.target, ...$attrs, 'data-slot': undefined }"
      :class="prefix('focus:outline-none absolute inset-0')"
      raw
    />

    <div v-if="props.image || !!slots.header" data-slot="header" :class="b24ui.header({ class: props.b24ui?.header })">
      <slot name="header" :b24ui="b24ui">
        <component
          :is="ImageComponent"
          v-bind="typeof props.image === 'string' ? { src: props.image, alt: props.title } : { alt: props.title, ...props.image }"
          data-slot="image"
          :class="b24ui.image({ class: props.b24ui?.image, to: !!props.to })"
        />
      </slot>
    </div>

    <div data-slot="body" :class="b24ui.body({ class: props.b24ui?.body })">
      <slot name="body">
        <div v-if="(date || !!slots.date) || (props.badge || !!slots.badge)" data-slot="meta" :class="b24ui.meta({ class: props.b24ui?.meta })">
          <slot name="badge">
            <B24Badge
              v-if="props.badge"
              color="air-tertiary"
              v-bind="typeof props.badge === 'string' ? { label: props.badge } : props.badge"
              data-slot="badge"
              :class="b24ui.badge({ class: props.b24ui?.badge })"
            />
          </slot>

          <time v-if="date || !!slots.date" :datetime="datetime" data-slot="date" :class="b24ui.date({ class: props.b24ui?.date })">
            <slot name="date">
              {{ date }}
            </slot>
          </time>
        </div>

        <Primitive v-if="props.title || !!slots.title" :as="as.title" data-slot="title" :class="b24ui.title({ class: props.b24ui?.title })">
          <slot name="title">
            {{ props.title }}
          </slot>
        </Primitive>

        <div v-if="props.description || !!slots.description" data-slot="description" :class="b24ui.description({ class: props.b24ui?.description })">
          <slot name="description">
            {{ props.description }}
          </slot>
        </div>

        <div v-if="props.authors?.length || !!slots.authors" data-slot="authors" :class="b24ui.authors({ class: props.b24ui?.authors })">
          <slot name="authors" :b24ui="b24ui">
            <template v-if="props.authors?.length">
              <B24AvatarGroup v-if="props.authors.length > 1">
                <B24Link
                  v-for="(author, index) in props.authors"
                  :key="index"
                  :to="author.to"
                  :target="author.target"
                  data-slot="avatar"
                  :class="b24ui.avatar({ class: props.b24ui?.avatar, to: !!author.to })"
                  raw
                >
                  <B24Avatar v-bind="author.avatar" />
                </B24Link>
              </B24AvatarGroup>
              <B24User v-else v-bind="props.authors[0]" />
            </template>
          </slot>
        </div>
      </slot>
    </div>

    <div v-if="!!slots.footer" data-slot="footer" :class="b24ui.footer({ class: props.b24ui?.footer })">
      <slot name="footer" />
    </div>
  </Primitive>
</template>
