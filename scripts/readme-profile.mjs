#!/usr/bin/env node
import { existsSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { parse } from 'yaml'

const root = fileURLToPath(new URL('../', import.meta.url))
const registry = JSON.parse(readFileSync(resolve(root, '.github/contributing/repository-profiles.json'), 'utf8'))
const catalog = parse(readFileSync(resolve(root, registry.templatesCatalog), 'utf8'))
const projects = new Map(Object.entries(registry.repositories).map(([name, project]) => [
  name, { ...project, name, repository: `bx-shef/${name}` }
]))
const publicPages = new Map(Object.entries(registry.publicPages))

function ownSite(value) {
  try {
    const url = new URL(value)
    return url.protocol === 'https:' && /(?:^|\.)bx-shef\.by$/.test(url.hostname)
  } catch {
    return false
  }
}

// The public catalog is the allowlist and source of template URLs and descriptions.
for (const item of catalog.items) {
  const name = `b24-ui-template-${item.id}`
  const website = item.links.find(link => /^(?:Открыть демо$|Демо:)/.test(link.label))?.to
  // Catalog text lands in Markdown tables and HTML attributes: keep it to one plain line.
  const plain = value => typeof value === 'string' && /^[^\n\r|<>[\]`]+$/.test(value)
  if (!/^[a-z0-9-]+$/.test(item.id) || item.repository !== `bx-shef/${name}` || !ownSite(website) || !plain(item.title) || !plain(item.description) || projects.has(name)) {
    throw new Error(`Некорректная запись в каталоге: ${item.id}`)
  }
  projects.set(name, {
    ...registry.templateProfile,
    name,
    repository: item.repository,
    displayName: `${item.title} (${item.framework === 'vue' ? 'Vue + Vite' : 'Nuxt'})`,
    summary: item.description,
    website,
    topics: ['bitrix24', 'template', 'vue', item.framework === 'vue' ? 'vite' : 'nuxt']
  })
}

const html = value => value.replaceAll('&', '&amp;').replaceAll('"', '&quot;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
const shields = (path, color) => `https://img.shields.io/${path}?style=flat&labelColor=121118&color=${color}`
const staticBadge = (label, value, color = '4B3CD0') => {
  const encode = text => encodeURIComponent(text.replaceAll('-', '--').replaceAll('_', '__'))
  return shields(`badge/${encode(label)}-${encode(value)}-${color}`, color)
}

function badge(source, alt, href) {
  const image = `<img src="${html(source)}" alt="${html(alt)}">`
  return href ? `<a href="${html(href)}">${image}</a>` : image
}

function renderHeader(project) {
  const { banner, website, displayName, heading, summary, linkLabel, readmeLink, repository, licenseLabel } = project
  const repoUrl = `https://github.com/${repository}`
  const badges = []
  if (project.profile === 'toolsai') {
    badges.push(badge(staticBadge('Tools AI', 'семейство'), 'Семейство Tools AI', 'https://cowork.bx-shef.by/toolsai'))
    badges.push(badge(staticBadge('Битрикс24', 'коробка', '2fc6f6'), 'Битрикс24 коробка'))
  } else if (project.platform) {
    badges.push(badge(staticBadge(...project.platform, '2fc6f6'), project.platform.join(' '), website))
  }
  if (project.module) badges.push(badge(staticBadge('Модуль', project.module), `Модуль ${project.module}`))
  if (project.releaseSource === 'github') {
    badges.push(badge(shields(`github/v/release/${repository}`, '4B3CD0'), 'Выпуск GitHub', `${repoUrl}/releases`))
  }
  if (project.npm) {
    badges.push(badge(shields(`npm/v/${project.npm}`, '4B3CD0'), `npm ${project.npm}`, `https://www.npmjs.com/package/${project.npm}`))
  }
  badges.push(badge(staticBadge('Лицензия', licenseLabel), licenseLabel, 'LICENSE'))
  return [
    '<p align="center">',
    `  <a href="${html(website)}"><img src="${html(banner)}" alt="${html(displayName)}" width="100%"></a>`,
    '</p>',
    '',
    '<p align="center">',
    ...badges.map(item => `  ${item}`),
    '</p>',
    '',
    `# ${heading || displayName}`,
    '',
    summary,
    '',
    `[${linkLabel}](${readmeLink || website})`
  ]
}

function renderFamily(project) {
  return [
    '## Другие проекты семейства',
    '',
    '| Проект | Назначение |',
    '| --- | --- |',
    ...project.peers.map((name) => {
      const peer = projects.get(name) ?? publicPages.get(name)
      if (!peer || name === project.name) throw new Error(`Недопустимый проект семейства: ${name}`)
      const link = peer.profile === 'toolsai' ? `https://github.com/${peer.repository}` : peer.website
      return `| [${peer.displayName}](${link}) | ${peer.summary} |`
    })
  ]
}

function replaceBlock(lines, name, content) {
  const start = `<!-- bx-shef-${name}:start -->`
  const end = `<!-- bx-shef-${name}:end -->`
  const first = lines.indexOf(start)
  const last = lines.indexOf(end)
  if (first === -1 || last <= first || lines.lastIndexOf(start) !== first || lines.lastIndexOf(end) !== last) {
    throw new Error(`Нужна одна корректная пара маркеров ${start} / ${end}.`)
  }
  if (lines.slice(first + 1, last).some(line => /^<!-- bx-shef-(?:header|family):/.test(line))) {
    throw new Error(`Вложенные маркеры в блоке ${name}.`)
  }
  lines.splice(first + 1, last - first - 1, ...content)
}

function checkFiles(project, readme) {
  const directory = dirname(readme)
  const license = readFileSync(resolve(directory, 'LICENSE'), 'utf8')
  const matchesLicense = project.licenseLabel === 'MIT'
    ? /^MIT License\s|Permission is hereby granted, free of charge, to any person obtaining a copy/i.test(license)
    : /Все права защищены/i.test(license) && !/^MIT License\s/i.test(license)
  if (!matchesLicense) throw new Error(`Проверьте обозначение лицензии в ${readme}.`)
  for (const path of [project.banner, project.readmeLink].filter(Boolean)) {
    if (!/^https:\/\//.test(path) && !existsSync(resolve(directory, path))) {
      throw new Error(`Нет файла ${path} для ${readme}.`)
    }
  }
}

function main() {
  const [mode, name, path, ...rest] = process.argv.slice(2)
  if (rest.length || !['--metadata', '--check', '--dry-run', '--write'].includes(mode) || !projects.has(name)) {
    throw new Error('Использование: node scripts/readme-profile.mjs --metadata|--check|--dry-run|--write <репозиторий> [путь к README.md]')
  }
  const project = projects.get(name)
  if (mode === '--metadata') {
    if (path) throw new Error('--metadata не принимает путь к README.')
    process.stdout.write(`${JSON.stringify(project, null, 2)}\n`)
    return
  }

  const readme = resolve(path || 'README.md')
  checkFiles(project, readme)
  const current = readFileSync(readme, 'utf8')
  const ending = current.includes('\r\n') ? '\r\n' : '\n'
  const lines = current.split(ending)
  if (project.profile !== 'template') replaceBlock(lines, 'header', renderHeader(project))
  replaceBlock(lines, 'family', renderFamily(project))
  const expected = lines.join(ending)
  if (mode === '--dry-run') process.stdout.write(expected)
  if (mode === '--write' && expected !== current) writeFileSync(readme, expected)
  if (mode === '--check' && expected !== current) throw new Error(`Устарели блоки в ${readme}. Сравните вывод --dry-run и обновите через PR.`)
}

try {
  main()
} catch (error) {
  console.error(error.message)
  process.exitCode = 1
}
