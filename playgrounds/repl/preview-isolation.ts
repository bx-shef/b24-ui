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

// Compare the whole upstream declaration. Removing individual permissions
// would silently inherit new ones on a dependency upgrade.
const upstream = [
  'allow-forms',
  'allow-modals',
  'allow-pointer-lock',
  'allow-popups',
  'allow-same-origin',
  'allow-scripts',
  'allow-top-navigation-by-user-activation'
]

export function restrictPreview(source: string) {
  const permissions = upstream.map(value => '\t\t\t\t"' + value + '"').join(',\n')
  const declaration = 'sandbox.setAttribute("sandbox", [\n' + permissions + '\n\t\t\t].join(" "));'
  // Chromium suppresses even local submit handlers without allow-forms.
  // Put the policy before all content and all REPL substitutions.
  const head = 'var srcdoc_default = "<!doctype html>\\n<html>\\n  <head>'
  const policy = `<meta http-equiv="Content-Security-Policy" content="form-action 'none'; base-uri 'none'">`
  if (source.split(head).length !== 2 || source.split(declaration).length !== 2 || source.split('sandbox.setAttribute("sandbox",').length !== 2) {
    throw new Error('Review @vue/repl sandbox permissions before upgrading.')
  }
  return source.replace(declaration, 'sandbox.setAttribute("sandbox", "allow-scripts allow-forms");')
    .replace(head, head + JSON.stringify(policy).slice(1, -1))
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
      const syncOnLoad = 'switchPreviewTheme();'
      if (source.split(evaluate).length !== 2 || source.split('AppComponent.name = \'Repl\'').length !== 3 || source.split(syncOnLoad).length !== 2) {
        throw new Error('Review @vue/repl sandbox and theme handling before upgrading.')
      }
      isolated = true
      return restrictPreview(source).replace(syncOnLoad, '')
        .replace(evaluate, 'previewOptions.value?.customCode?.prepareUpdate?.(proxy, codeToEval, modules, isSSR);' + evaluate)
    },
    generateBundle() {
      if (!isolated) throw new Error('Missing isolated @vue/repl preview in Play build.')
    }
  }
}
