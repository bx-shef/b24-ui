import { crmReadVersion, crmSegment } from '@bxshefby/b24jssdk'
import { createCrmSource } from '../../playgrounds/nuxt/app/qa590/source.ts'

/**
 * @param {import('@bxshefby/b24jssdk').B24Frame | import('@bxshefby/b24jssdk').B24Hook} client
 * @param {Omit<Parameters<typeof createCrmSource>[1], 'entity' | 'equivalentList'>} host
 */
export function connectDeals(client, host) {
  const { v3 } = client.actions
  return createCrmSource({ crmReadVersion, crmSegment, actions: { v3 } }, { ...host, entity: 2 })
}

// Only use an initialized application frame. The caller owns versioning and validation.
/**
 * @param {import('@bxshefby/b24jssdk').B24Frame} client
 * @param {string} key
 */
export function userSetting(client, key) {
  if (!key.trim()) throw new Error('Empty option name')
  return {
    read() {
      /** @type {unknown} */
      const value = client.options.userGet(key)
      if (value == null) return
      if (typeof value !== 'string') throw new Error('Invalid option format')
      return value
    },
    /** @param {string} value */
    write(value) {
      return client.options.userSet(key, value)
    }
  }
}
