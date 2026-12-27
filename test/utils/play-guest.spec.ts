import { afterEach, expect, it, vi } from 'vitest'
import document from '../../docs/examples/play-counter/play-project.json?raw'
import { gitProject, loadGitProject } from '../../playgrounds/repl/src/gitProject'
import { guestProgram } from '../../playgrounds/repl/src/guestProgram'
import { validScene } from '../../playgrounds/repl/src/guestSchema'
import { readDocument } from '../../playgrounds/repl/src/projectDocument'

const bytes = new TextEncoder().encode(document)
const files = readDocument(bytes)
const sha = 'b'.repeat(40)
const url = 'https://github.com/bx-shef/b24-ui/blob/' + sha + '/docs/examples/play-counter/play-project.json'
const controller = new AbortController()

afterEach(() => vi.unstubAllGlobals())

it('pins a public GitHub document and only requests its raw bytes', async () => {
  const project = gitProject(url)
  expect(gitProject(project.hash)).toEqual(project)
  const get = vi.fn(async () => new Response(bytes))
  vi.stubGlobal('fetch', get)
  expect(await loadGitProject(project.hash, controller.signal)).toEqual(files)
  expect(get).toHaveBeenCalledExactlyOnceWith(url.replace('github.com', 'raw.githubusercontent.com').replace('/blob/', '/'), expect.objectContaining({
    credentials: 'omit', redirect: 'error', referrerPolicy: 'no-referrer', cache: 'no-store'
  }))
})

it.each(['main', 'a'.repeat(39), '..', 'x%2Fy', 'x%5Cy', '%2e%2e', '', 'x?y', 'x#y', 'x\\y', 'x:y'])('rejects invalid revisions or segments %s before fetch', async (part) => {
  const get = vi.fn()
  vi.stubGlobal('fetch', get)
  await expect(loadGitProject(url.replace(sha, part), controller.signal)).rejects.toThrow()
  if (part !== 'main' && part.length !== 39) expect(() => gitProject(url.replace('/docs/', '/' + part + '/'))).toThrow()
  expect(get).not.toHaveBeenCalled()
})

it.each([url.replace('github.com', 'github.com.example'), url + '?token=x', url + '#x', url.replace('play-project.json', 'other.json')])('refuses untrusted URL %#', (bad) => {
  expect(() => gitProject(bad)).toThrow()
})

it('rejects redirects, malformed documents and oversize streams with or without a declared length', async () => {
  for (const response of [
    new Response(bytes, { status: 302 }), new Response('[]'),
    new Response(bytes, { headers: { 'Content-Length': '32001' } }),
    new Response(new ReadableStream({ start(c) {
      c.enqueue(new Uint8Array(32000))
      c.enqueue(new Uint8Array(1))
      c.close()
    } }))
  ]) {
    vi.stubGlobal('fetch', async () => response)
    await expect(loadGitProject(url, controller.signal)).rejects.toThrow(/Скачайте/)
  }
})

it('compiles the pinned fixture to bounded data with two local actions', () => {
  const scene = guestProgram(files)
  expect(validScene(scene)).toBe(true)
  expect(scene.values).toEqual(['Задачи команды', 0])
  const data = JSON.stringify(scene)
  expect(data).toContain('"delta":1')
  expect(data).toContain('"set":0')
  expect(data).not.toContain('function add')
  for (const node of [{ tag: 'a' }, { index: 2 }, { attrs: { href: 'link' } }, { action: { index: 1, delta: 2 } }]) {
    expect(validScene({ values: scene.values, nodes: [{ tag: 'B24Button', attrs: {}, children: [], ...node }] })).toBe(false)
  }
})

it.each(['<script setup>run()</script><template><div/></template>', '<template><div v-html="html" /></template>',
  '<template><img src="file" /></template>', '<template><p>{{ fn() }}</p></template>',
  '<template><form /></template>', '<template><B24Button to="/" /></template>',
  '<script setup>const n = ref(0)</script><template><p>{{ n }}</p></template>',
  '<script setup>import type { ref } from "vue"\nconst n = ref(0)</script><template><p>{{ n }}</p></template>',
  '<script setup>import App from "./App.vue"</script><template><App /></template>'])('keeps unsupported source inert %#', (source) => {
  expect(() => guestProgram({ 'App.vue': source })).toThrow()
})

it('rejects child state under a conditional and unused modules', () => {
  expect(() => guestProgram({ ...files, 'App.vue': files['App.vue']!.replace('<Counter />', '<div v-if="title"><Counter /></div>') })).toThrow()
  expect(() => guestProgram({ ...files, 'unused.ts': 'run()' })).toThrow()
})
