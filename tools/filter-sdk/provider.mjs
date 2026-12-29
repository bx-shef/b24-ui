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

// SDK 3.8.1 mutates its cache before the parent acknowledges the write.
// All adapters sharing the same OptionsManager must agree on pending/failed keys.
/** @type {WeakMap<object, Map<string, 'pending' | 'failed'>>} */
const writes = new WeakMap()

/**
 * @param {import('@bxshefby/b24jssdk').B24Frame} client
 * @param {string} key
 */
export function userSetting(client, key) {
  if (!key.trim() || Object.hasOwn(Object.prototype, key)) throw new Error('Invalid option name')
  const options = client.options
  const states = writes.get(options) ?? new Map()
  writes.set(options, states)
  return {
    read() {
      if (states.has(key)) throw new Error('Option write not confirmed')
      /** @type {unknown} */
      let value
      try {
        value = options.userGet(key)
      } catch (error) {
        if (error instanceof Error && error.message === `user.option.${key} not set`) return
        throw error
      }
      if (value == null) return
      if (typeof value !== 'string') throw new Error('Invalid option format')
      return value
    },
    /** @param {string} value */
    async write(value) {
      if (typeof value !== 'string' || !value.trim()) throw new Error('Invalid option format')
      if (states.get(key) === 'pending') throw new Error('Option write in progress')
      states.set(key, 'pending')
      try {
        await options.userSet(key, value)
        states.delete(key)
      } catch (error) {
        states.set(key, 'failed')
        throw error
      }
    }
  }
}
