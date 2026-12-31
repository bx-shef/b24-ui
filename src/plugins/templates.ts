import fs from 'node:fs'
import path from 'node:path'
import { resolve, normalize } from 'pathe'
import { consola } from 'consola'
import type { UnpluginOptions } from 'unplugin'
import type { Bitrix24UIOptions } from '../unplugin'
import { getTemplates, COMPONENT_DETECTION_WATCH_RE, CSS_TEMPLATE_FILENAME } from '../templates'
import { componentDetection, detectUsedComponents, resolveExtraScanDirs } from '../utils/components'

/**
 * This plugin is responsible for getting the generated virtual templates and
 * making them available to the Vue build.
 */
export default function TemplatePlugin(options: Bitrix24UIOptions, componentDir?: string, runtimeDir?: string) {
  const detection = componentDetection(options)
  // `detectedComponents` is assigned in the `vite.config` hook (below), before
  // any template's `getContents` runs — so `componentDetection`
  // can narrow CSS to the themes in use (see `getTemplates`).
  const vue: { detectedComponents?: Set<string>, dev?: boolean, runtimeDir?: string } = { runtimeDir }
  const templates = getTemplates(options, undefined, undefined, vue)
  let root = ''
  let scanDirs: string[] = []
  let packageDirs: string[] = []
  let templateFiles: Record<string, string> = {}

  async function detect(warn = true) {
    if (!componentDir) return
    return detectUsedComponents([root, ...scanDirs], 'B24', componentDir, Array.isArray(detection) ? detection : undefined,
      { prose: options.prose !== false && !!(options.prose || options.mdc), packages: packageDirs, warn })
  }

  const templateKeys = new Set(templates.map(t => `#build/${t.filename}`))

  async function writeTemplates(root: string) {
    const map: Record<string, string> = {}
    const dir = path.join(root, 'node_modules', '.b24ui-nuxt')
    const createdDirs = new Set<string>()
    for (const template of templates) {
      if (!template.write || !template.filename) {
        continue
      }
      const filePath = path.join(dir, template.filename)
      const fileDir = path.dirname(filePath)
      if (!createdDirs.has(fileDir)) {
        if (!fs.existsSync(fileDir)) {
          fs.mkdirSync(fileDir, { recursive: true })
        }
        createdDirs.add(fileDir)
      }

      const contents = await template.getContents!({} as any)
      // Skip rewriting identical files so we don't churn mtimes on every config
      // resolve, which needlessly invalidates watchers and Tailwind's source scan.
      let existing: string | null = null
      try {
        existing = fs.readFileSync(filePath, 'utf8')
      } catch (error: any) {
        if (error.code !== 'ENOENT') {
          throw error
        }
      }
      if (existing !== contents) {
        fs.writeFileSync(filePath, contents)
      }

      map[`#build/${template.filename}`] = filePath
    }
    return map
  }

  return {
    name: 'bitrix24:b24ui:templates',
    enforce: 'pre',
    vite: {
      async config(config, env) {
        vue.dev = env?.command === 'serve'
        // `config.root` is not resolved yet when `config` hooks run, so a
        // CLI-provided root (e.g. `vite some/dir`) can still be relative here.
        // Alias targets must be absolute: Vite 8 warns on relative targets and
        // resolvers like @tailwindcss/vite reject them, which silently drops
        // every theme class from the generated CSS.
        // `options.root` lets setups like `electron-vite` override the location
        // when `config.root` points to a sub-directory Tailwind doesn't scan.
        root = resolve(options.root || config.root || '.')

        if (detection && componentDir) {
          // `scanPackages` packages resolve b24ui components from `node_modules`
          // and user component dirs can sit outside the root: detection has to
          // scan both or their components lose their theme CSS.
          packageDirs = resolveExtraScanDirs(root, options.scanPackages)
          scanDirs = resolveExtraScanDirs(root, undefined, options.components ? options.components.dirs : undefined)
          vue.detectedComponents = await detect()

          if (vue.detectedComponents?.size) {
            consola.success(`Bitrix24 UI detected ${vue.detectedComponents.size} components in use (including dependencies)`)
          } else {
            consola.info('Bitrix24 UI detected no components in use, including all components')
          }
        }

        templateFiles = await writeTemplates(root)

        return {
          resolve: {
            alias: templateFiles
          }
        }
      },
      // A component used for the first time in dev needs its theme CSS: detect
      // again when the source changes, and rewrite `b24ui.css` when the set does
      configureServer(server) {
        if (!detection || !componentDir) {
          return
        }

        let closed = false
        async function update() {
          const detected = await detect(false)
          const previous = vue.detectedComponents
          if (detected?.size === previous?.size && [...(detected ?? [])].every(component => previous?.has(component))) {
            return
          }

          const added = [...(detected ?? [])].filter(component => !previous?.has(component))
          if (added.length) {
            consola.success(`Bitrix24 UI detected new components: ${added.join(', ')}`)
          }

          const css = templates.find(template => template.filename === CSS_TEMPLATE_FILENAME)!
          vue.detectedComponents = detected
          try {
            const contents = await css.getContents!({} as any)

            // Vite ignores node_modules, so notify Tailwind explicitly.
            const file = templateFiles[`#build/${CSS_TEMPLATE_FILENAME}`]
            if (file && !closed && (!fs.existsSync(file) || fs.readFileSync(file, 'utf8') !== contents)) {
              fs.writeFileSync(file, contents)
              server.watcher.emit('change', file)
            }
          } catch (error) {
            vue.detectedComponents = previous
            throw error
          }
        }

        // One run at a time: a save during a run schedules one more after it
        let running = false
        let pending = false
        async function redetect() {
          if (running) {
            pending = true
            return
          }
          running = true
          do {
            pending = false
            try {
              await update()
            } catch (error) {
              consola.error('Bitrix24 UI could not detect the components in use', error)
            }
          } while (pending && !closed)
          running = false
        }

        // Vite only watches its own root: the scan root (`options.root`), component
        // dirs and linked packages outside it aren't watched otherwise
        const viteRoot = server.config.root
        const outside = [root, ...scanDirs, ...packageDirs].filter(dir => dir !== viteRoot && !dir.startsWith(`${viteRoot}/`) && !dir.includes('/node_modules/'))
        if (outside.length) {
          server.watcher.add(outside)
        }

        let timer: ReturnType<typeof setTimeout> | undefined
        const onFile = (event: string, file: string) => {
          file = normalize(file)
          if ((event === 'add' || event === 'change' || event === 'unlink') && COMPONENT_DETECTION_WATCH_RE.test(file) && !file.includes('/node_modules/')) {
            clearTimeout(timer)
            timer = setTimeout(redetect, 100)
          }
        }
        server.watcher.on('all', onFile)
        server.httpServer?.once('close', () => {
          closed = true
          clearTimeout(timer)
          server.watcher.off('all', onFile)
        })
      }
    },
    resolveId(id) {
      if (templateKeys.has(id + '.ts')) {
        return id.replace('#build/', 'virtual:bitrix24-ui-templates/') + '.ts'
      }
    },
    loadInclude: id => templateKeys.has(id.replace('virtual:bitrix24-ui-templates/', '#build/')),
    load(id) {
      id = id.replace('virtual:bitrix24-ui-templates/', '#build/')
      return templates.find(t => `#build/${t.filename}` === id)!.getContents!({} as any)
    }
  } satisfies UnpluginOptions
}
