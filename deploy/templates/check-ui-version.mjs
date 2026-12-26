#!/usr/bin/env node
// uiVersion в docs/content/templates.yml — версия Bitrix24 UI, на которой собран шаблон на проверенной
// ревизии. Правда — package-lock.json шаблона на этом SHA (bx-shef/b24-ui#226): версия, которую npm
// поставил (`node_modules/@bxshefby/b24ui-nuxt`), а не диапазон из package.json. Workflow
// template-images.yml зовёт скрипт после клона шаблона на проверенном коммите main — сеть не нужна.
//
//   UI_VERSION=<uiVersion из каталога> node deploy/templates/check-ui-version.mjs <каталог шаблона>
import { existsSync, readFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

export const UI_PACKAGE = '@bxshefby/b24ui-nuxt'

/** Версия Bitrix24 UI, которую ставит package-lock.json шаблона. Бросает ошибку, если её нет. */
export function lockedUiVersion(lockText) {
  const lock = JSON.parse(lockText)
  const version = lock?.packages?.[`node_modules/${UI_PACKAGE}`]?.version
  if (typeof version !== 'string' || version === '') throw new Error(`package-lock.json: нет ${UI_PACKAGE}`)
  return version
}

/** Бросает ошибку, если uiVersion каталога не совпадает с версией из package-lock.json шаблона. */
export function checkUiVersion(uiVersion, lockText) {
  const locked = lockedUiVersion(lockText)
  if (uiVersion !== locked) {
    throw new Error(`uiVersion ${JSON.stringify(uiVersion)} в docs/content/templates.yml, а package-lock.json шаблона ставит ${UI_PACKAGE} ${locked}`)
  }
  return locked
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const dir = process.argv[2]
  const uiVersion = process.env.UI_VERSION
  if (!dir || !uiVersion) throw new Error('Usage: UI_VERSION=<version> check-ui-version.mjs <template dir>')
  const file = join(dir, 'package-lock.json')
  if (!existsSync(file)) throw new Error(`${file}: нет package-lock.json — версию Bitrix24 UI не сверить`)
  console.log(`${UI_PACKAGE} ${checkUiVersion(uiVersion, readFileSync(file, 'utf-8'))} = uiVersion`)
}
