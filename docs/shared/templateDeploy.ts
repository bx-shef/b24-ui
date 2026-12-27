import { z } from 'zod'

const sha = z.string().regex(/^[a-f0-9]{40}$/)
const evidence = z.object({
  sha,
  url: z.string().regex(/^https:\/\/github\.com\/bx-shef\/[\w-]+\/(?:actions\/runs\/\d+|issues\/\d+#issuecomment-\d+)$/)
}).strict()

// catalog — профиль vibecode.json. Команды сборки выполняются до упаковки на runner.
export const templateDeploy = z.object({
  vibecode: z.object({
    sha,
    install: z.literal('npm ci'),
    build: z.literal('npm run build'),
    archiveRoot: z.literal('.'),
    port: z.literal(3000),
    serverEnv: z.array(z.string().regex(/^[A-Z][A-Z0-9_]*$/)),
    checks: z.array(z.string().regex(/^\/[a-z0-9/-]+$/)),
    routeText: z.string().min(1).optional(),
    guide: z.literal('https://vibecode.bitrix24.tech/docs/infra/deploy/deploy'),
    action: z.string().regex(/^bx-shef\/b24-ui-template-starter@[a-f0-9]{40}$/),
    catalog: z.discriminatedUnion('runtime', [
      z.object({
        runtime: z.literal('node24'),
        directory: z.literal('.output'),
        start: z.literal('node server/index.mjs'),
        healthPath: z.literal('/')
      }).strict(),
      z.object({
        runtime: z.literal('static'),
        directory: z.literal('dist'),
        healthPath: z.literal('/')
      }).strict()
    ]),
    local: evidence.optional(),
    live: evidence.optional()
  }).strict().refine(p => p.catalog.runtime !== 'static' || (p.serverEnv.length === 0 && p.checks.length > 0 && !!p.routeText), 'Для static нужны прямой маршрут и текст страницы без серверных переменных')
    .refine(p => [p.local, p.live].every(result => !result || result.sha === p.sha), 'Результат проверки относится к другому SHA')
}).strict()

export type TemplateDeploy = z.infer<typeof templateDeploy>
