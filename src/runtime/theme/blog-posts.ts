import { defineTheme } from '../utils/theme'
/**
 * BlogPosts
 * Display a list of blog posts in a responsive grid layout.
 * ---
 * Ported from nuxt/ui v4 `src/runtime/theme/blog-posts.ts` as is: layout only, no colors.
 */
export default defineTheme({
  slots: { root: 'flex flex-col gap-8 lg:gap-y-16' },
  variants: {
    orientation: {
      horizontal: { root: 'sm:grid sm:grid-cols-2 lg:grid-cols-3' },
      vertical: { root: '' }
    }
  }
})
