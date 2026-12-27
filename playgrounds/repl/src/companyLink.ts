import { initialLayout, parseLayout } from '../../../docs/utils/liveForm'
import source from './company.vue.txt?raw'
import { writePlayLink } from './playLink'

// Convert only the allowlisted field schema. Never interpolate raw URL data.
export function companyLink(hash: string) {
  const layout = hash ? parseLayout(hash.slice(1)) : initialLayout()
  return writePlayLink({ 'App.vue': source.replace('__LAYOUT__', JSON.stringify(layout, null, 2)) })
}
