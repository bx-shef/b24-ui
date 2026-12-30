// Runs only in the disposable Docker build stage, after the catalog and checkout checks.
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

const prefix = 'Демонстрация шаблона. '
export const message = 'Это демонстрационная версия шаблона. Компании, товары, цены и предложения вымышлены и не являются офертой.'

export function installNotice(root, site) {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(site)) throw new Error('Invalid template id')
  const vue = site.endsWith('-vue')
  const dir = vue ? 'src' : 'app'
  const href = `https://b24-ui.bx-shef.by/templates/#template-${site}`
  const content = `<div class="demo-copy"><span>${message}</span><a href="${href}">Взять шаблон</a></div>`
  const styles = `
.demo-notice {
  box-sizing: border-box;
  width: 100%;
  background: #0855a5;
  color: white;
  padding-inline: 12px;
  font: 500 14px/1.4 system-ui, sans-serif;
}
.demo-copy {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: 0 16px;
  text-align: center;
  max-width: 1200px;
  margin: auto;
}
.demo-copy span { padding-block: 6px; text-wrap: balance; }
.demo-copy a {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 44px;
  padding-inline: 6px;
  color: white;
  font-weight: 700;
  text-decoration: underline;
  text-underline-offset: 3px;
}
.demo-copy a:focus-visible { outline: 2px solid white; outline-offset: -3px; }
.demo-notice.banner { position: relative; z-index: auto; background: #0855a5; }
.demo-notice.banner [data-slot="container"],
.demo-notice.banner [data-slot="center"],
.demo-notice.banner [data-slot="title"] {
  display: block;
  height: auto;
  max-width: none;
  padding: 0;
  white-space: normal;
  overflow: visible;
  color: inherit;
  font: inherit;
}
.demo-notice.banner :is([data-slot="left"], [data-slot="right"]) { display: none; }
/* Full-screen workspaces share the viewport with the notice, including when the text wraps. */
.demo-frame, .demo-body { display: contents; }
.demo-frame:has(.demo-workspace) { display: flex; flex-direction: column; height: 100dvh; }
.demo-frame > .demo-notice { flex: none; }
.demo-frame:has(.demo-workspace) > .demo-body { display: block; position: relative; flex: 1; min-height: 220px; }
.demo-body .demo-workspace { position: absolute; inset: 0; height: 100%; }
`
  function replace(path, pattern, to) {
    const file = join(root, path)
    const input = readFileSync(file, 'utf8')
    if (input.match(pattern)?.length !== 1) throw new Error(`Expected one insertion point in ${path}: ${pattern}`)
    writeFileSync(file, input.replace(pattern, to))
  }

  writeFileSync(join(root, dir, 'DemoNotice.vue'), `<template>
  <B24Banner class="demo-notice" color="air-primary" role="region" aria-label="О демонстрации" :close="false">
    <template #title>${content}</template>
  </B24Banner>
</template>
<style>${styles}</style>
`, { flag: 'wx' })

  for (const path of vue ? ['src/App.vue'] : ['app/app.vue', 'app/error.vue']) {
    replace(path, /<script setup lang="ts">/g, `$&\nimport DemoNotice from './DemoNotice.vue'`)
    replace(path, /<B24App [^>]*>/g, '$&\n<div class="demo-frame"><DemoNotice /><div class="demo-body">')
    replace(path, /<\/B24App>/g, '</div></div>$&')
  }
  if (!vue) {
    // Decorate the final metadata, including error pages and client navigations.
    mkdirSync(join(root, 'app/plugins'), { recursive: true })
    writeFileSync(join(root, 'app/plugins/demo-notice.js'), `import { injectHead } from '#imports'

export default defineNuxtPlugin(() => {
  const head = injectHead()
  const prefix = ${JSON.stringify(prefix)}
  head.push({ meta: [
    { name: 'description', content: prefix.trim(), tagPriority: 'low' },
    { property: 'og:description', content: prefix.trim(), tagPriority: 'low' }
  ] })
  head.hooks.hook('tags:afterResolve', ({ tags }) => {
    for (const [attr, key] of [['name', 'description'], ['property', 'og:description']]) {
      const tag = tags.find(t => t.tag === 'meta' && t.props[attr] === key)
      if (tag && !String(tag.props.content || '').startsWith(prefix.trim())) {
        tag.props.content = prefix + (tag.props.content || '')
      }
    }
  })
})
`, { flag: 'wx' })
  } else {
    if (site === 'chat-vue') {
      for (const attr of ['name="description"', 'property="og:description"']) {
        replace('index.html', new RegExp('<meta ' + attr + ' content="', 'g'), '$&' + prefix)
      }
    } else {
      const path = site === 'starter-vue' ? 'src/utils/pageMeta.ts' : 'src/page-meta.ts'
      replace(path, /export function pageMeta\(path: string\) \{/g, `$&
  const page = originalPageMeta(path)
  return { ...page, description: ${JSON.stringify(prefix)} + page.description }
}

function originalPageMeta(path: string) {`)
    }
    // Initial HTML for clients without JS. Vue replaces the children of #app on mount.
    for (const file of site === 'starter-vue' ? ['index.html', 'mock-first/index.html'] : ['index.html']) {
      replace(file, /<\/head>/g, `<style>${styles}</style>$&`)
      replace(file, /<div id="app"><\/div>/g, `<div id="app"><div class="demo-notice" role="region" aria-label="О демонстрации">${content}</div></div>`)
    }
  }
  if (/^(?:chat|dashboard)(?:-vue)?$/.test(site)) {
    replace(`${dir}/layouts/default.vue`, /<B24DashboardGroup\b/g, '$& class="demo-workspace"')
  }
  if (site === 'calendar') {
    replace('app/app.vue', /class="isolate relative flex h-svh/g, 'class="demo-workspace isolate relative flex h-svh')
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  installNotice(process.cwd(), JSON.parse(readFileSync('template-build.json', 'utf8')).template)
}
