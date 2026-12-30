import { h } from 'vue'
import { mount } from '@vue/test-utils'
import { mountSuspended } from '@nuxt/test-utils/runtime'
import { expect, it, vi } from 'vitest'
import Theme from '../../src/runtime/components/Theme.vue'
import DatasetSelector from '../../src/runtime/components/DatasetSelector.vue'
import FieldCatalogDialog from '../../src/runtime/components/FieldCatalogDialog.vue'
import PresetList from '../../src/runtime/components/PresetList.vue'
import { provider } from '../fixtures/datasets'
import { query, schema, scope } from '../fixtures/filter'

it('merges DatasetSelector root classes and respects a disabled theme default', () => {
  const listDatasets = vi.fn(provider.listDatasets)
  const wrapper = mount(Theme, {
    props: { props: { datasetSelector: { disabled: true } }, b24ui: { datasetSelector: { root: 'theme-source' } } },
    slots: {
      default: () => h(DatasetSelector, {
        current: schema, context: scope, query, provider: { ...provider, listDatasets }, validate: async () => true,
        class: 'local-source', b24ui: { select: 'local-select' }
      })
    }
  })
  try {
    expect(listDatasets).not.toHaveBeenCalled()
    expect(wrapper.get('.local-source').classes()).toContain('theme-source')
    expect(wrapper.find('.local-select').exists()).toBe(true)
  } finally {
    wrapper.unmount()
  }
})

it('applies PresetList overrides while retaining the active variant', () => {
  const personal = { ...scope, kind: 'personal' } as const
  const wrapper = mount(Theme, {
    props: { b24ui: { presetList: { row: 'theme-row', root: 'theme-list' } } },
    slots: {
      default: () => h(PresetList, {
        scope: personal,
        draft: { presetId: 'test', applied: query.applied, visibleFields: query.select, summary: { tokens: [] } },
        items: [{
          id: 'test', name: 'Мой фильтр', revision: 1, version: 1, scope: personal,
          applied: query.applied, visibleFields: query.select, permissions: { edit: true, delete: true }
        }],
        class: 'local-list', b24ui: { label: 'local-label' }
      })
    }
  })
  try {
    expect(wrapper.get('.local-list').classes()).toContain('theme-list')
    expect(wrapper.get('[data-slot=row]').classes()).toContain('theme-row')
    expect(wrapper.get('.local-label').classes()).toContain('font-medium')
  } finally {
    wrapper.unmount()
  }
})

it('forwards FieldCatalogDialog overrides through the modal and nested checkbox', async () => {
  const wrapper = await mountSuspended(Theme, {
    props: { b24ui: { fieldCatalogDialog: { root: 'theme-catalog', check: 'theme-check', checkboxBase: 'theme-box' } } },
    slots: {
      default: () => h(FieldCatalogDialog, {
        open: true, mode: 'filter', modelValue: query.select,
        fields: schema.fields.map((item, index) => ({ ...item, group: index ? 'Поля' : 'Основные' })),
        class: 'local-catalog', b24ui: { fields: 'local-fields' }
      })
    }
  })
  try {
    const catalog = document.querySelector('.local-catalog')!
    expect(catalog.classList.contains('theme-catalog')).toBe(true)
    expect(catalog.querySelector('[data-slot=check].theme-check')).not.toBeNull()
    expect(catalog.querySelector('.local-fields [role=checkbox].theme-box')).not.toBeNull()
  } finally {
    wrapper.unmount()
  }
})
