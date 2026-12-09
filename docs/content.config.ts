import { z } from 'zod'
import { defineCollection } from '@nuxt/content'

// const Image = z.object({
//   src: z.string(),
//   alt: z.string().optional(),
//   width: z.number().optional(),
//   height: z.number().optional()
// })

const Avatar = z.object({
  src: z.string(),
  alt: z.string().optional()
})

const Button = z.object({
  label: z.string(),
  iconName: z.string().optional(),
  avatar: Avatar.optional(),
  to: z.string().optional(),
  target: z.enum(['_blank', '_self']).optional(),
  color: z.enum(['air-primary', 'air-primary-success', 'air-primary-alert', 'air-primary-copilot', 'air-secondary', 'air-secondary-alert', 'air-secondary-accent', 'air-secondary-accent-1', 'air-secondary-accent-2', 'air-secondary-no-accent', 'air-tertiary', 'air-tertiary-accent', 'air-tertiary-no-accent', 'air-selection', 'air-boost']).optional(),
  size: z.enum(['xss', 'xs', 'sm', 'md', 'lg', 'xl']).optional(),
  id: z.string().optional(),
  class: z.string().optional()
})

const PageFeature = z.object({
  title: z.string(),
  description: z.string().optional(),
  iconName: z.string(),
  to: z.string().optional(),
  target: z.enum(['_blank', '_self']).optional()
})

const PageHero = z.object({
  title: z.string(),
  description: z.string(),
  links: z.array(Button).optional()
})

const Step = z.object({
  code: z.string(),
  filename: z.string(),
  lang: z.string(),
  note: z.string().optional()
})

const Page = z.object({
  title: z.string(),
  description: z.string(),
  hero: PageHero
})

export const collections = {
  docs: defineCollection({
    type: 'page',
    source: [{
      include: 'docs/**/*'
    }],
    schema: z.object({
      // Upstream's commit added `content`; auditing the enum against the
      // frontmatter while porting it turned up three more values this repo
      // already writes and never declared — `deprecated`, `components` (the
      // typography pages) and `integrations` (the i18n page). The value still
      // reaches the collection at runtime, so nothing failed; what was wrong is
      // the contract, and with it the `category` union the MCP tools filter on.
      // `test/utils/search-components.spec.ts` now keeps the two in step.
      category: z.enum(['layout', 'form', 'element', 'navigation', 'data', 'overlay', 'dashboard', 'page', 'chat', 'content', 'components', 'integrations', 'editor', 'color-mode', 'i18n', 'deprecated']).optional(),
      // Alternate names from other ecosystems, so an MCP search for
      // "segmented control" or "combobox" reaches the right component.
      keywords: z.array(z.string()).optional(),
      index: z.boolean().optional(),
      framework: z.enum(['nuxt', 'vue']).optional(),
      badge: z.string().optional(),
      navigation: z.object({
        title: z.string().optional(),
        badge: z.string().optional()
      }),
      links: z.array(Button)
    })
  }),
  index: defineCollection({
    type: 'page',
    source: 'index.yml',
    schema: Page.extend({
      hero: PageHero.extend({
        command: z.string()
      }),
      reasons: z.array(PageFeature.extend({ to_vue: z.string().optional() })),
      steps: z.array(z.object({
        title: z.string(),
        nuxt: Step,
        vue: Step
      }))
    })
  }),
  // figma: defineCollection({
  //   type: 'page',
  //   source: 'figma.yml',
  //   schema: Page.extend({
  //     features1: PageSection,
  //     cta1: PageSection,
  //     section1: PageSection.extend({
  //       tabs: z.array(z.object({
  //         label: z.string(),
  //         src: z.string(),
  //         width: z.number().optional(),
  //         height: z.number().optional(),
  //         alt: z.string().optional()
  //       })).optional()
  //     }),
  //     section2: PageSection.extend({
  //       image: Image
  //     }),
  //     section3: PageSection.extend({
  //       image: Image
  //     }),
  //     features2: PageSection,
  //     section4: PageSection.extend({
  //       steps: z.array(z.object({
  //         title: z.string(),
  //         description: z.string(),
  //         to: z.string().optional(),
  //         target: z.string().optional(),
  //         image: Image
  //       }))
  //     }),
  //     customers: PageSection.extend({
  //       items: z.array(z.object({
  //         src: z.string(),
  //         alt: z.string()
  //       }))
  //     }),
  //     faq: PageSection.extend({
  //       items: z.array(z.object({
  //         label: z.string(),
  //         content: z.string(),
  //         defaultOpen: z.boolean().optional()
  //       }))
  //     })
  //   })
  // }),
  showcase: defineCollection({
    type: 'page',
    source: 'showcase.yml',
    schema: Page.extend({
      items: z.array(z.object({
        name: z.string(),
        url: z.string(),
        screenshotUrl: z.string().optional(),
        screenshotOptions: z.object({
          delay: z.number().optional(),
          width: z.number().optional(),
          cookies: z.array(z.string()).optional(),
          removeElements: z.array(z.string()).optional()
        }).optional()
      }))
    })
  }),
  vibecoding: defineCollection({
    type: 'page',
    source: 'vibecoding.yml',
    schema: Page.extend({
      sections: z.array(z.object({
        id: z.string(),
        title: z.string(),
        description: z.string(),
        items: z.array(z.object({
          title: z.string(),
          description: z.string(),
          code: z.string().optional(),
          lang: z.string().optional(),
          links: z.array(Button).optional()
        })).optional()
      }))
    })
  }),
  templates: defineCollection({
    type: 'page',
    source: 'templates.yml',
    schema: Page.extend({
      items: z.array(z.object({
        // Стабильный код шаблона: по нему MCP ищет запись, а сайт — превью (bx-shef/b24-ui#202)
        id: z.string().regex(/^[a-z0-9-]+$/),
        title: z.string(),
        description: z.string(),
        // owner/repo на GitHub, без адреса: ссылку и README строят из него
        repository: z.string().regex(/^[\w.-]+\/[\w.-]+$/).optional(),
        // Полный SHA коммита `repository`, из которого собрано опубликованное демо: ссылки на исходники
        // и README ведут на эту ревизию, а не на main (решение владельца 02.12.2026, шаблоны 1:1)
        revision: z.string().regex(/^[0-9a-f]{40}$/).optional(),
        // Превью из docs/public, путь от корня сайта (baseURL добавляет страница)
        image: z.string().startsWith('/assets/templates/').optional(),
        uiVersion: z.string().optional(),
        // Атрибуция исходных шаблонов на проверенной ревизии
        sources: z.array(z.string().url()).optional(),
        // Особые правила шаблона для задачи агенту: что сохранить, какое основное действие проверить (#254)
        agent_notes: z.array(z.string()).optional(),
        iconName: z.string().optional(),
        framework: z.enum(['nuxt', 'vue']),
        features: z.array(PageFeature).optional(),
        links: z.array(Button).optional(),
        open_links: z.array(Button).optional(),
        deploy_links: z.array(Button).optional()
      }))
    })
  })
  // community: defineCollection({
  //   type: 'page',
  //   source: 'community.yml',
  //   schema: Page.extend({
  //     items: z.array(z.object({
  //       label: z.string(),
  //       description: z.string(),
  //       avatar: Avatar,
  //       user: z.object({
  //         name: z.string(),
  //         avatar: Avatar,
  //         to: z.string()
  //       }),
  //       to: z.string()
  //     }))
  //   })
  // }),
  // team: defineCollection({
  //   type: 'page',
  //   source: 'team.yml',
  //   schema: Page
  // }),
  // releases: defineCollection({
  //   type: 'page',
  //   source: 'releases.yml',
  //   schema: Page
  // })
}
