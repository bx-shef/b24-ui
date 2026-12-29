import assert from 'node:assert/strict'
import test from 'node:test'
import { OptionsManager } from '@bxshefby/b24jssdk'
import { createFrameStores } from './storage.ts'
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

test('three scoped stores restore through a fresh OptionsManager and preserve an empty list', async () => {
  const saved = {}
  const send = async (_, { name, value }) => {
    saved[name] = value
  }
  const scope = { memberId: 'qa', install: 'app', user: 'qa', context: 'list', dataset: 'crm.deal', revision: '1' }
  const owner = { ...scope, kind: 'personal' }
  const signal = new AbortController().signal
  const field = 'crm.deal.id'
  const permissions = { filterable: true, displayable: true, sortable: true, editable: false }
  const schema = {
    version: 1, datasetId: scope.dataset, revision: scope.revision,
    fields: [{ key: field, type: 'integer', permissions, capabilities: permissions, operators: ['='] }]
  }
  function open(filterId, current = scope, transport = send) {
    return createFrameStores(frame(saved, transport), {
      scope: current, filterId, schema: { ...schema, revision: current.revision }, titles: ['QA'], allow: c => c.value === 7
    })
  }
  const layout = { visibleFields: [field], select: [field] }
  const applied = { logic: 'and', conditions: [{ field, operator: '=', value: 7 }] }
  const view = {
    snapshot: { search: 'example', applied, visibleFields: [field], presetId: 'p' },
    sorting: [{ id: field, desc: true }], pageSize: 20
  }
  const preset = {
    version: 1, revision: 0, id: 'p', scope: owner, name: 'QA', pinned: true,
    permissions: { edit: true, delete: true }, applied, visibleFields: [field]
  }
  const first = open('a')
  await first.layout.save(scope, 'a', layout)
  await first.view.save(scope, 'a', view)
  const created = await first.presets.save(preset, 0)
  assert.equal(Object.keys(saved).length, 3)
  const second = open('a')
  assert.deepEqual(await second.layout.load(scope, 'a'), layout)
  assert.deepEqual(await second.view.load(scope, 'a'), view)
  assert.deepEqual(await second.presets.list(owner, signal), [{ ...created, order: 0 }])
  assert.deepEqual(await open('b').presets.list(owner, signal), [])
  assert.equal(await open('b').view.load(scope, 'b'), null)
  await assert.rejects(second.layout.clear({ ...scope, user: 'other' }, 'a'), /forbidden/)
  await assert.rejects(second.view.save(scope, 'b', view), /forbidden/)
  const changed = { ...scope, revision: '2' }
  await assert.rejects(open('a', changed).view.load(changed, 'a'), /schema-changed/)
  const denied = open('a', scope, async () => {
    throw new Error('denied')
  })
  await assert.rejects(denied.presets.remove(owner, 'p', created.revision), /denied/)
  assert.equal((await open('a').presets.list(owner, signal)).length, 1)
  await second.presets.remove(owner, 'p', created.revision)
  await second.view.clear(scope, 'a')
  const third = open('a')
  assert.deepEqual(await third.presets.list(owner, signal), [])
  assert.equal(await third.view.load(scope, 'a'), null)
  assert.deepEqual(await third.layout.load(scope, 'a'), layout)
  const key = Object.keys(saved).find(name => name.startsWith('view.'))
  saved[key] = 'null'
  await assert.rejects(open('a').view.load(scope, 'a'))
})
