import assert from 'node:assert/strict'
import test from 'node:test'
import { OptionsManager } from '@bxshefby/b24jssdk'
import { userSetting } from './provider.mjs'

// Exercise the installed SDK. Only the parent window transport is local.
function frame(values, send) {
  return { options: new OptionsManager({ send }).initData({ USER_OPTIONS: { ...values } }) }
}

test('first visit, isolation, empty presets and a new SDK instance', async () => {
  const saved = {}
  const send = async (command, data) => {
    assert.equal(command, 'setUserOption')
    assert.equal(data.isSafely, true)
    saved[data.name] = data.value
  }
  const client = frame(saved, send)
  const presets = userSetting(client, 'deals.presets')
  assert.equal(presets.read(), undefined)
  await presets.write('[]')
  await userSetting(client, 'deals.layout').write('{"fields":["title"]}')
  const reopened = frame(saved, send)
  assert.equal(userSetting(reopened, 'deals.presets').read(), '[]')
  assert.equal(userSetting(reopened, 'deals.layout').read(), '{"fields":["title"]}')
  assert.equal(userSetting(reopened, 'companies.presets').read(), undefined)
})

test('a rejected parent write cannot be read back as persisted through another adapter', async () => {
  const request = Promise.withResolvers()
  let attempt = 0
  const client = frame({}, async () => {
    if (++attempt === 1) await request.promise
  })
  const view = userSetting(client, 'view')
  const other = userSetting(client, 'view')
  const pending = view.write('{"text":"test"}')
  assert.throws(() => other.read(), /not confirmed/)
  await assert.rejects(other.write('{}'), /in progress/)
  request.reject(new Error('ACCESS_DENIED'))
  await assert.rejects(pending, /ACCESS_DENIED/)
  assert.throws(() => userSetting(client, 'view').read(), /not confirmed/)
  await other.write('{}')
  assert.equal(view.read(), '{}')
})

test('malformed options and unrelated errors never become an empty layout', async () => {
  const client = frame({ layout: { version: 2 } }, async () => {})
  assert.throws(() => userSetting(client, 'layout').read(), /Invalid option format/)
  assert.throws(() => userSetting(client, '__proto__'), /Invalid option name/)
  await assert.rejects(userSetting(client, 'view').write(''), /Invalid option format/)
  client.options.userGet = () => {
    throw new Error('ACCESS_DENIED')
  }
  assert.throws(() => userSetting(client, 'layout').read(), /ACCESS_DENIED/)
})
