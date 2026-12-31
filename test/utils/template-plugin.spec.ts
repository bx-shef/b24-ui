import { EventEmitter } from 'node:events'
import { mkdtempSync, readFileSync, realpathSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join, normalize } from 'pathe'
import { describe, it, expect, afterAll, vi } from 'vitest'
import TemplatePlugin from '../../src/plugins/templates'
import { defaultOptions } from '../../src/utils/defaults'

const runtimeDir = join(process.cwd(), 'src/runtime')
const root = normalize(realpathSync.native(mkdtempSync(join(tmpdir(), 'b24ui-redetect-'))))

afterAll(() => rmSync(root, { recursive: true, force: true }))

describe('component detection in the Vite dev server', { timeout: 20000 }, () => {
  it('rewrites `b24ui.css` and updates the detected list when a newly used component shows up', async () => {
    writeFileSync(join(root, 'App.vue'), '<template><B24Button /></template>\n')

    const plugin = TemplatePlugin({ ...defaultOptions } as any, join(runtimeDir, 'components'), runtimeDir) as any
    const { resolve: { alias } } = await plugin.vite.config({ root }, { command: 'serve' })
    const uiCss = alias['#build/b24ui.css']
    expect(readFileSync(uiCss, 'utf8')).toContain('@source ' + JSON.stringify(join(runtimeDir, 'theme')))
    expect(readFileSync(uiCss, 'utf8')).toMatch(/--b24ui-themes:[^;]*\bcalendar\b/)
    expect(readFileSync(uiCss, 'utf8')).not.toMatch(/--b24ui-detected:[^;]*\bcalendar\b/)

    const watcher = Object.assign(new EventEmitter(), { emit: vi.fn(EventEmitter.prototype.emit), add: vi.fn() })
    const server = { config: { root }, watcher, httpServer: new EventEmitter() }
    plugin.vite.configureServer(server)

    const file = join(root, 'Extra.vue')
    writeFileSync(file, '<template><B24Calendar /></template>\n')
    watcher.emit('all', 'add', file)

    await vi.waitFor(() => expect(readFileSync(uiCss, 'utf8')).toMatch(/--b24ui-detected:[^;]*\bcalendar\b/), { timeout: 5000 })
    // Vite doesn't watch `node_modules`, so the plugin reports the change itself
    expect(watcher.emit).toHaveBeenCalledWith('change', uiCss)
    // And again for the next one
    expect(readFileSync(uiCss, 'utf8')).not.toMatch(/--b24ui-detected:[^;]*\bcarousel\b/)
    const next = join(root, 'Next.vue')
    writeFileSync(next, '<template><B24Carousel /></template>\n')
    watcher.emit('all', 'add', next)

    await vi.waitFor(() => expect(readFileSync(uiCss, 'utf8')).toMatch(/--b24ui-detected:[^;]*\bcarousel\b/), { timeout: 5000 })
    server.httpServer.emit('close')
    expect(watcher.listenerCount('all')).toBe(0)
  })

  it('watches the scan root when Vite runs from a directory inside it', async () => {
    const plugin = TemplatePlugin({ ...defaultOptions, root } as any, join(runtimeDir, 'components'), runtimeDir) as any
    await plugin.vite.config({ root: join(root, 'renderer') }, { command: 'serve' })

    const watcher = Object.assign(new EventEmitter(), { add: vi.fn() })
    plugin.vite.configureServer({ config: { root: join(root, 'renderer') }, watcher, moduleGraph: { getModuleById: vi.fn() }, reloadModule: vi.fn() })

    expect(watcher.add).toHaveBeenCalledWith([root])
  })
})
