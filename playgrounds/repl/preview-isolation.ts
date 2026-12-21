import type { Connect, Plugin } from 'vite'

// Only the public library bundle needs cross-origin imports in local development.
function servePreviewAssets({ middlewares }: { middlewares: Connect.Server }) {
  middlewares.use((req, res, next) => {
    if (/^\/(?:play\/)?bitrix24-b24ui(?:\.[\w-]+)*\.(?:js|css)$/.test(req.url ?? '')) {
      res.setHeader('Access-Control-Allow-Origin', '*')
    }
    next()
  })
}

// @vue/repl 4.7.2 has no sandbox prop. Give user code an opaque origin so it
// cannot read the chat, and let a theme change recreate the iframe. Calling
// switchPreviewTheme on load would recreate it forever without contentDocument.
export function isolatePreview(): Plugin {
  let isolated = false
  return {
    name: 'repl:isolate-preview',
    enforce: 'pre',
    configureServer: servePreviewAssets,
    configurePreviewServer: servePreviewAssets,
    transform(source, id) {
      if (!id.split('?')[0]!.endsWith('/@vue/repl/dist/vue-repl.js')) return
      const evaluate = 'await proxy.eval(codeToEval);'
      const permission = '"allow-same-origin",'
      const syncOnLoad = 'switchPreviewTheme();'
      if (source.split(evaluate).length !== 2 || source.split('AppComponent.name = \'Repl\'').length !== 3 || source.split(permission).length !== 2 || source.split(syncOnLoad).length !== 2) {
        throw new Error('Review @vue/repl sandbox and theme handling before upgrading.')
      }
      isolated = true
      return source.replace(permission, '').replace(syncOnLoad, '')
        .replace(evaluate, 'previewOptions.value?.customCode?.prepareUpdate?.(proxy, codeToEval, modules, isSSR);' + evaluate)
    },
    generateBundle() {
      if (!isolated) throw new Error('Missing isolated @vue/repl preview in Play build.')
    }
  }
}
