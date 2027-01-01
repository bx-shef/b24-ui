import { defineTheme } from '../utils/theme'
/**
 * BlogPost
 * A customizable article to display in a blog page.
 * ---
 * Ported from nuxt/ui v4 `src/runtime/theme/blog-post.ts`: the same slots and the same
 * `orientation`, `variant` (`outline`, `soft`, `subtle`, `ghost`, `naked`),
 * `to` and `image` variants. Upstream's surfaces are `theme.colors` utilities;
 * here they are air design tokens:
 * - `outline` — the `outline` design surface (`PageCard`'s), ring instead of
 *   border, as upstream, so the card does not grow by the stroke;
 * - `soft` / `subtle` — the `tinted-no-accent` surface, `subtle` with its stroke;
 * - `ghost` / `naked` — no surface, the image keeps its shadow;
 * - date and description — the outline secondary content on every surface
 *   (`PageCard`'s description colour); `soft` / `subtle` describe in the
 *   `tinted-no-accent` content, a step darker, as upstream's `text-toned`;
 * - the focus ring is the design focus token
 *   (`--ui-color-design-outline-focused-stroke`), not `primary`;
 * - hover mixes the surface with `--ui-color-bg-state-hover-default`, as
 *   `PageCard` does.
 *
 * Sizes: title 22px (`--ui-font-size-3xl`, upstream `text-xl` 20px is not on
 * the air scale), description 16px, date 14px.
 *
 * @see src/runtime/theme/page-card.ts
 */
export default defineTheme({
  slots: {
    root: 'relative group/blog-post flex flex-col rounded-lg overflow-hidden',
    header: 'relative overflow-hidden aspect-[16/9] w-full pointer-events-none',
    body: 'min-w-0 flex-1 flex flex-col',
    footer: '',
    image: 'object-cover object-top w-full h-full',
    title: 'b24ui-heading text-(length:--ui-font-size-3xl)/[normal] text-pretty font-[number:var(--b24ui-font-weight-heading,var(--ui-font-weight-semi-bold))] text-(--ui-color-design-outline-content)',
    description: 'mt-1 text-(length:--ui-font-size-xl)/[normal] text-pretty',
    authors: 'pt-4 mt-auto flex flex-wrap gap-x-3 gap-y-1.5',
    avatar: '',
    meta: 'flex items-center gap-2 mb-2',
    date: 'text-(length:--ui-font-size-md)',
    badge: ''
  },
  variants: {
    orientation: {
      horizontal: {
        root: 'lg:grid lg:grid-cols-2 lg:items-center gap-x-8',
        body: 'justify-center p-[var(--b24ui-gutter,calc(var(--spacing)*4))] sm:p-[var(--b24ui-gutter,calc(var(--spacing)*6))] lg:px-0'
      },
      vertical: {
        root: 'flex flex-col',
        body: 'p-[var(--b24ui-gutter,calc(var(--spacing)*4))] sm:p-[var(--b24ui-gutter,calc(var(--spacing)*6))]'
      }
    },
    variant: {
      outline: {
        root: 'bg-(--ui-color-design-outline-bg) ring ring-(--ui-color-design-outline-stroke)',
        date: 'text-(--ui-color-design-outline-content-secondary)',
        description: 'text-(--ui-color-design-outline-content-secondary)'
      },
      soft: {
        root: 'bg-(--ui-color-design-tinted-na-bg)',
        date: 'text-(--ui-color-design-outline-content-secondary)',
        description: 'text-(--ui-color-design-tinted-na-content)'
      },
      subtle: {
        root: 'bg-(--ui-color-design-tinted-na-bg) ring ring-(--ui-color-design-tinted-na-stroke)',
        date: 'text-(--ui-color-design-outline-content-secondary)',
        description: 'text-(--ui-color-design-tinted-na-content)'
      },
      ghost: {
        date: 'text-(--ui-color-design-outline-content-secondary)',
        description: 'text-(--ui-color-design-outline-content-secondary)',
        header: 'shadow-lg rounded-lg'
      },
      naked: {
        root: 'p-0 sm:p-0',
        date: 'text-(--ui-color-design-outline-content-secondary)',
        description: 'text-(--ui-color-design-outline-content-secondary)',
        header: 'shadow-lg rounded-lg'
      }
    },
    to: {
      true: {
        root: 'outline-(--ui-color-design-outline-focused-stroke) has-[>a:focus-visible]:outline-[length:var(--b24ui-focus-width,2px)] transition',
        image: 'transform transition-transform ease-out motion-reduce:transition-none group-hover/blog-post:scale-110',
        avatar: 'inline-flex transform transition-transform ease-out motion-reduce:transition-none hover:scale-115 rounded-full outline-(--ui-color-design-outline-focused-stroke) focus-visible:outline-[length:var(--b24ui-focus-width,2px)]'
      }
    },
    image: {
      true: { base: '' }
    }
  },
  compoundVariants: [{
    variant: 'outline',
    to: true,
    class: {
      root: 'hover:bg-[color-mix(in_srgb,_var(--ui-color-design-outline-bg)_100%,_var(--ui-color-bg-state-hover-default-hex)_var(--ui-color-bg-state-hover-default-opacity))]'
    }
  }, {
    variant: 'soft',
    to: true,
    class: {
      root: 'hover:bg-[color-mix(in_srgb,_var(--ui-color-design-tinted-na-bg)_100%,_var(--ui-color-bg-state-hover-default-hex)_var(--ui-color-bg-state-hover-default-opacity))]'
    }
  }, {
    variant: 'subtle',
    to: true,
    class: {
      root: 'hover:bg-[color-mix(in_srgb,_var(--ui-color-design-tinted-na-bg)_100%,_var(--ui-color-bg-state-hover-default-hex)_var(--ui-color-bg-state-hover-default-opacity))] hover:ring-(--ui-color-design-outline-na-stroke)'
    }
  }, {
    variant: ['outline', 'subtle'],
    to: true,
    class: {
      root: 'has-[>a:focus-visible]:ring-(--ui-color-design-filled-stroke)'
    }
  }, {
    variant: 'ghost',
    to: true,
    class: {
      root: 'hover:bg-(--ui-color-bg-state-hover-default)',
      header: 'group-hover/blog-post:shadow-none transition-[box-shadow,border-radius] ease-out'
    }
  }, {
    variant: 'ghost',
    to: true,
    orientation: 'vertical',
    class: {
      header: 'group-hover/blog-post:rounded-b-none'
    }
  }, {
    variant: 'ghost',
    to: true,
    orientation: 'horizontal',
    class: {
      header: 'group-hover/blog-post:rounded-e-none'
    }
  }, {
    orientation: 'vertical',
    image: false,
    variant: 'naked',
    class: {
      body: 'p-0 sm:p-0'
    }
  }],
  defaultVariants: {
    variant: 'outline'
  }
})
