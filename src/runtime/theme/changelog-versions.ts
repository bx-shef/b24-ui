import { defineTheme } from '../utils/theme'
/**
 * ChangelogVersions
 * Display a list of changelog versions in a timeline.
 * ---
 * Ported from nuxt/ui v4 `src/runtime/theme/changelog-versions.ts`: the same slots.
 * The timeline line is `--ui-color-divider-default` (upstream `bg-border`), the
 * scroll beam the `filled` (accent) design background (upstream `bg-primary`).
 * The line sits at `start-36` (upstream `start-32`) — under the dot of the
 * wider indicator column in `changelog-version.ts`.
 */
export default defineTheme({
  slots: {
    root: 'relative',
    container: 'flex flex-col gap-y-8 sm:gap-y-12 lg:gap-y-16',
    indicator: 'absolute hidden lg:block overflow-hidden inset-y-3 start-36 h-full w-px bg-(--ui-color-divider-default) -ms-[8.5px]',
    beam: 'absolute start-0 top-0 w-full bg-(--ui-color-design-filled-bg) will-change-[height]'
  }
})
