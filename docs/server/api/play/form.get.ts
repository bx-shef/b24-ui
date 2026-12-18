import { isFormConfigValid } from '../../../shared/devRequestForm'

export default defineEventHandler((event) => {
  const { b24FormScriptUrl, b24FormId, b24FormSecret } = useRuntimeConfig(event).public
  // The same public embed identifiers used by DevRequestForm on /dev-request/.
  const form = { scriptUrl: b24FormScriptUrl, id: b24FormId, secret: b24FormSecret }
  if (!isFormConfigValid(form)) throw createError({ statusCode: 404 })
  return form
})
