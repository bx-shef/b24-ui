import { expect, it } from 'vitest'
import * as compiler from 'vue/compiler-sfc'
import { extractProject, extractionRequest } from '../../playgrounds/repl/src/playExtract'
import { batchFiles } from '../../playgrounds/repl/src/playBatch'

const task = { screen: 'Companies.vue', variable: 'companies', module: 'data.ts' }
const source = `<script setup lang="ts">
import { ref } from 'vue'
const companies = ref([{ name: 'Весна', active: true, count: 0 }])
</script>
<template><p>{{ companies[0].name }}</p></template>`
const project = { 'App.vue': source }

it('extracts a fresh dataset per instance and undoes the entire project', () => {
  expect(extractionRequest('Вынеси экран в Companies.vue и данные companies в data.ts')).toEqual(task)
  const batch = extractProject(compiler, project, task)
  const next = batchFiles(project, batch, false)
  expect(next['App.vue']).toContain('./Companies.vue')
  expect(next['Companies.vue']).toContain('ref(createPlayData())')
  expect(next['data.ts']).toContain('Весна')
  for (const name of ['App.vue', 'Companies.vue']) {
    expect(compiler.compileScript(compiler.parse(next[name]!).descriptor, { id: name, inlineTemplate: true }).content).toContain('setup')
  }
  expect(batchFiles(next, batch, true)).toEqual(project)
  expect(() => batchFiles({ ...next, 'data.ts': 'manual' }, batch, true)).toThrow()
  expect(() => extractProject(compiler, { ...project, 'DATA.ts': 'manual' }, task)).toThrow()
})

it.each(['[load()]', '[item]', '[{ name: title }]', '[{ ...record }]', '[{ [key]: 1 }]', '[{ title }]', '[{ value: () => 1 }]'])('retains expressions in the original project %s', (value) => {
  expect(() => extractProject(compiler, { 'App.vue': source.replace(/\[\{.*\}\]/, value) }, task)).toThrow()
})

it.each(['../Companies.vue', 'Companies.js', 'Companies.vue?x=1', 'Companies.vue\nдругой запрос'])('rejects ambiguous extraction %s', (name) => {
  expect(extractionRequest('Вынеси экран в ' + name + ' и данные companies в data.ts')).toBe(false)
})

it('keeps incomplete split requests local and rejects typed initializers', () => {
  expect(extractionRequest('Вынеси экран и данные в отдельные файлы')).toBe(false)
  expect(extractionRequest('Пожалуйста, вынеси экран в Companies.vue и данные companies в data.ts')).toEqual(task)
  for (const code of [source.replace('companies =', 'companies: Row[] ='), source.replace('ref(', 'ref<Row[]>(')]) {
    expect(() => extractProject(compiler, { 'App.vue': code }, task)).toThrow('TypeScript')
  }
})
