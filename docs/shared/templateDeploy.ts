import { z } from 'zod'

const url = z.string().regex(/^https:\/\/github\.com\/bx-shef\/b24-ui-template-[a-z0-9-]+\/(?:blob\/main\/(?:docs\/VIBECODE\.md|vibecode\.json)|actions\/workflows\/vibecode\.yml)$/)
const base = z.object({
  sha: z.string().regex(/^[a-f0-9]{40}$/),
  install: z.literal('npm ci'),
  build: z.literal('npm run build'),
  prepare: z.literal('bash scripts/prepare-vibecode.sh').optional(),
  port: z.literal(3000),
  archiveRoot: z.literal('.'),
  serverEnv: z.array(z.string().regex(/^[A-Z][A-Z0-9_]*$/)),
  config: url,
  guide: url,
  workflow: url
})

// Only the checked, public subset of each repository's vibecode.json reaches Nuxt Content.
export const templateDeploy = z.object({
  vibecode: z.discriminatedUnion('profile', [
    base.extend({
      profile: z.literal('nitro'),
      runtime: z.literal('node24'),
      directory: z.enum(['.output', 'vibe-dist']),
      start: z.literal('node server/index.mjs'),
      healthPath: z.literal('/api/health'),
      dataDirs: z.array(z.string().regex(/^\/opt\/data\/b24-[a-z0-9-]+$/)).length(1).optional()
    }).strict(),
    base.extend({
      profile: z.literal('static'),
      runtime: z.literal('static'),
      directory: z.literal('dist'),
      healthPath: z.literal('/')
    }).strict()
  ])
}).strict()

export type TemplateDeploy = z.infer<typeof templateDeploy>
