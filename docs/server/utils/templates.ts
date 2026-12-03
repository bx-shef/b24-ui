// Каталог шаблонов для MCP (инструменты, ресурс, промпты). Логика общая со страницами — docs/shared/templates.ts,
// единый источник данных — docs/content/templates.yml (коллекция `templates`).
export {
  ADAPTATION_RULES,
  TEMPLATE_LINKS,
  filterTemplates,
  findTemplate,
  templateAdaptationPrompt,
  templateDemoUrl,
  templatePrompt,
  templateReadmeUrl,
  templateRevision,
  templateSourceUrl,
  templateSummary
} from '../../shared/templates'
export type { TemplateRecord } from '../../shared/templates'
