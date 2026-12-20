import type { Plugin } from 'vite'

// @vue/repl runs Sucrase separately on script and template, then combines
// them in one module. Keep ?. and ?? native in the render function to avoid
// declaring duplicate helpers. Script class fields still need ES transforms.
export function nativeExpressions(): Plugin {
  let patched = false
  return {
    name: 'repl:native-expressions',
    enforce: 'pre',
    transform(source, id) {
      if (!/\/@vue\/repl\/dist\/chunks\/core-[\w-]+\.js$/.test(id.split('?')[0]!)) return
      const signature = 'function transformTS(src, isJSX) {'
      const options = 'transforms: ["typescript", ...isJSX ? ["jsx"] : []],'
      const template = 'async function doCompileTemplate('
      const call = 'if (isTS) code = await transformTS(code, isJSX);'
      const start = source.indexOf(template)
      const end = source.indexOf('\n}', start)
      const body = source.slice(start, end)
      if ([signature, options, template].some(token => source.split(token).length !== 2) || end < 0 || body.split(call).length !== 2) {
        throw new Error('Review @vue/repl TypeScript transform before upgrading.')
      }
      patched = true
      return source.replace(signature, 'function transformTS(src, isJSX, disableESTransforms = false) {')
        .replace(options, options + ' disableESTransforms,')
        .replace(body, () => body.replace(call, 'if (isTS) code = await transformTS(code, isJSX, true);'))
    },
    generateBundle() {
      if (!patched) throw new Error('Missing @vue/repl TypeScript transform in Play build.')
    }
  }
}
