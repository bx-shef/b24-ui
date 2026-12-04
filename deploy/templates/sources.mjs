#!/usr/bin/env node
// Матрица сборки демо шаблонов — из единственного манифеста docs/content/templates.yml
// (поля id, repository, revision). Второго списка SHA нет: workflow template-images.yml
// получает матрицу только отсюда, а test/utils/docs-templates-single-source.spec.ts
// проверяет и сам разбор, и то, что workflow зовёт этот скрипт.
//
//   node deploy/templates/sources.mjs [docs/content/templates.yml]
//
// Печатает JSON [{site, repository, sha}]; в GitHub Actions ещё пишет `matrix=` в $GITHUB_OUTPUT.
import { appendFileSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { parse } from 'yaml'

const SHA = /^[0-9a-f]{40}$/
const ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/

/**
 * Разбирает каталог и возвращает матрицу сборки. Бросает ошибку, если у шаблона нет полного SHA,
 * репозиторий не `bx-shef/b24-ui-template-<id>`, код повторяется или ссылка на GitHub ведёт
 * не на ту же ревизию.
 */
export function templateSources(text) {
  const items = parse(text)?.items
  if (!Array.isArray(items) || items.length === 0) throw new Error('templates.yml: нет items')
  const seen = new Set()
  return items.map((item) => {
    const site = item?.id
    if (typeof site !== 'string' || !ID.test(site)) throw new Error(`templates.yml: неверный id ${JSON.stringify(site)}`)
    if (seen.has(site)) throw new Error(`templates.yml: id ${site} повторяется`)
    seen.add(site)
    const repository = `bx-shef/b24-ui-template-${site}`
    if (item.repository !== repository) throw new Error(`${site}: repository ${JSON.stringify(item.repository)}, ожидался ${repository}`)
    const sha = item.revision
    if (typeof sha !== 'string' || !SHA.test(sha)) throw new Error(`${site}: revision не полный SHA: ${JSON.stringify(sha)}`)
    for (const link of [...(item.links ?? []), ...(item.open_links ?? [])]) {
      const to = typeof link?.to === 'string' ? link.to : ''
      if (to.startsWith('https://github.com/') && to !== `https://github.com/${repository}/tree/${sha}`) {
        throw new Error(`${site}: ссылка ${to} не на ревизию ${sha}`)
      }
    }
    return { site, repository, sha }
  })
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const file = process.argv[2] ?? 'docs/content/templates.yml'
  const matrix = JSON.stringify(templateSources(readFileSync(file, 'utf-8')))
  console.log(matrix)
  if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `matrix=${matrix}\n`)
}
