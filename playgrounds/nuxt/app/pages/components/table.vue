<script setup lang="ts">
import { h, resolveComponent, ref, shallowRef } from 'vue'
import type { Ref } from 'vue'
import { upperFirst } from 'scule'
import type { TableColumn, TableFeatures, TableRow } from '@bxshefby/b24ui-nuxt'
import type { CellSelectionState, Column, ColumnPinningState, RowPinningState, RowSelectionState } from '@tanstack/vue-table'
import { cellSelectionFeature, createPaginatedRowModel, rowPaginationFeature } from '@tanstack/vue-table'
import { useClipboard, refDebounced } from '@vueuse/core'
import { useState } from '#imports'

const B24Button = resolveComponent('B24Button')
const B24Checkbox = resolveComponent('B24Checkbox')
const B24Badge = resolveComponent('B24Badge')
const B24DropdownMenu = resolveComponent('B24DropdownMenu')

const toast = useToast()
const { copy } = useClipboard()

type Payment = {
  id: string
  date: string
  status: 'paid' | 'failed' | 'refunded'
  firstName: string
  lastName: string
  email: string
  amount: number
}

const table = useTemplateRef('table')

const virtualize = ref(false)
const resizable = ref(false)
const resizeOnEnd = ref(false)
const cellSelectable = ref(false)

const statuses: Payment['status'][] = ['paid', 'failed', 'refunded']
const domains = ['gmail.com', 'outlook.com', 'yahoo.com', 'company.com', 'mail.com']
const firstNames = ['john', 'jane', 'alex', 'sarah', 'mike', 'emma', 'david', 'lisa', 'chris', 'anna']
const lastNames = ['smith', 'johnson', 'williams', 'brown', 'jones', 'garcia', 'miller', 'davis', 'rodriguez', 'martinez']

function makeData(id: number | string, index?: number): Payment {
  const i = index ?? Number(id)
  const firstName = firstNames[i % firstNames.length]!
  const lastName = lastNames[i % lastNames.length]!

  return {
    id: id.toString(),
    date: index !== undefined ? new Date(Date.now() - index * 3600000 * 2).toISOString() : new Date().toISOString(),
    firstName,
    lastName,
    status: statuses[i % statuses.length]!,
    email: `${firstName}.${lastName}${i > 100 ? Math.floor(i / 10) : ''}@${domains[i % domains.length]}`,
    amount: Math.floor(Math.random() * 900) + 100
  }
}

const data = useState<Payment[]>('data', () => Array.from({ length: 1000 }, (_, i) => makeData(45800 - i, i)))

function getRowItems(row: TableRow<Payment>) {
  return [
    {
      type: 'label' as const,
      label: 'Actions'
    },
    {
      label: 'Copy payment ID',
      onSelect() {
        copy(row.original.id)

        toast.add({
          title: 'Payment ID copied to clipboard!',
          color: 'air-primary-success',
          icon: 'i-bx24-outline-circle-check'
        })
      }
    },
    {
      label: row.getIsExpanded() ? 'Collapse' : 'Expand',
      onSelect() {
        row.toggleExpanded()
      }
    },
    {
      type: 'separator' as const
    },
    {
      label: 'View customer'
    },
    {
      label: 'View payment details'
    }
  ]
}

const rowPinning = ref<RowPinningState>({ top: [], bottom: [] })

const columns: TableColumn<Payment>[] = [
  {
    id: 'pin',
    cell: ({ row }) => h(B24Button, {
      'icon': row.getIsPinned() ? 'i-bx24-outline-unpin' : 'i-bx24-outline-pin',
      'color': row.getIsPinned() ? 'air-selection' : 'air-tertiary-no-accent',
      'aria-label': row.getIsPinned() ? 'Unpin row' : 'Pin row to top',
      'onClick': () => row.pin(row.getIsPinned() ? false : 'top')
    }),
    enableSorting: false,
    enableHiding: false,
    size: 64
  },
  {
    id: 'select',
    meta: {
      style: {
        td: {
          width: '20px',
          padding: '16px'
        }
      }
    },
    header: ({ table }) => h(B24Checkbox, {
      'modelValue': table.getIsAllPageRowsSelected() ? true : table.getIsSomePageRowsSelected() ? 'indeterminate' : false,
      'onUpdate:modelValue': (value: boolean | 'indeterminate') => table.toggleAllPageRowsSelected(!!value),
      'size': 'sm',
      'aria-label': 'Select all'
    }),
    cell: ({ row }) => h(B24Checkbox, {
      'modelValue': row.getIsSelected(),
      'onUpdate:modelValue': (value: boolean | 'indeterminate') => row.toggleSelected(!!value),
      'size': 'sm',
      'aria-label': 'Select row'
    }),
    enableSorting: false,
    enableHiding: false,
    size: 32
  },
  {
    id: 'actions',
    meta: {
      style: {
        td: {
          width: '20px',
          padding: '16px 4px'
        }
      }
    },
    enableHiding: false,
    cell: ({ row }) => {
      return h('div', { class: 'text-end' }, h(B24DropdownMenu, {
        'content': {
          align: 'center',
          side: 'right',
          sideOffset: -2
        },
        'arrow': true,
        'items': getRowItems(row),
        'aria-label': 'Actions dropdown'
      }, () => h(B24Button, {
        'icon': 'i-bx24-main-menu',
        'color': 'air-tertiary-no-accent',
        'size': 'sm',
        'class': 'ms-auto',
        'aria-label': 'Actions dropdown'
      })))
    },
    size: 64
  },
  {
    accessorKey: 'id',
    header: ({ column }) => getPinnedHeader(column, '#', 'start'),
    cell: ({ row }) => `#${row.getValue('id')}`,
    size: 84
  },
  {
    accessorKey: 'date',
    header: 'Date',
    meta: {
      class: {
        td: 'text-center font-(--ui-font-weight-semi-bold)',
        th: 'text-end text-(--ui-color-accent-main-success) w-[192px]'
      }
    },
    cell: ({ row }) => {
      return new Date(row.getValue('date')).toLocaleString('en-US', {
        day: 'numeric',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
        hour12: false,
        timeZone: 'UTC'
      })
    },
    size: 192
  },
  {
    accessorKey: 'status',
    header: ({ column }) => getPinnedHeader(column, 'Status', 'start'),
    cell: ({ row }) => {
      const color = ({
        paid: 'air-primary-success' as const,
        failed: 'air-primary-alert' as const,
        refunded: 'air-primary' as const
      })[row.getValue('status') as string]

      return h(B24Badge, { class: 'capitalize', color }, () => row.getValue('status'))
    },
    size: 102
  },
  {
    accessorKey: 'firstName',
    header: ({ column }) => getPinnedHeader(column, 'First Name', 'start'),
    cell: ({ row }) => h('div', { class: 'capitalize' }, row.getValue('firstName')),
    size: 128
  },
  {
    accessorKey: 'lastName',
    header: ({ column }) => getPinnedHeader(column, 'Last Name', 'start'),
    cell: ({ row }) => h('div', { class: 'capitalize' }, row.getValue('lastName')),
    size: 128
  },
  {
    accessorKey: 'email',
    enableSorting: true,
    header: ({ column }) => {
      const isSorted = column.getIsSorted()

      return h(B24Button, {
        color: 'air-tertiary-no-accent',
        label: 'Email',
        size: 'sm',
        class: '-mx-2.5 [--ui-btn-height:20px]',
        onClick: () => column.toggleSorting(column.getIsSorted() === 'asc')
      }, {
        trailing: () => h(isSorted ? (isSorted === 'asc' ? 'i-bx24-outline-chevron-top-l' : 'i-bx24-outline-chevron-down-l') : 'i-bx24-actions-sort', {
          class: 'text-(--ui-btn-color) shrink-0 size-(--ui-btn-icon-size)'
        })
      })
    },
    cell: ({ row }) => h('div', { class: 'lowercase' }, row.getValue('email')),
    size: 232
  },
  {
    accessorKey: 'amount',
    header: ({ column }) => h('div', { class: 'text-end' }, getPinnedHeader(column, 'Amount', 'end')),
    footer: ({ table }) => {
      const total = table.getPreFilteredRowModel().rows.reduce((acc, row) => acc + row.getValue<number>('amount'), 0)

      const formatted = new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'EUR'
      }).format(total)

      return h('div', { class: 'text-end font-(--ui-font-weight-medium)' }, `Total: ${formatted}`)
    },
    cell: ({ row }) => {
      const amount = Number.parseFloat(row.getValue('amount'))

      const formatted = new Intl.NumberFormat('en-US', {
        style: 'currency',
        currency: 'EUR'
      }).format(amount)

      return h('div', { class: 'text-end font-(--ui-font-weight-medium)' }, formatted)
    },
    size: 117
  }
]

function getPinnedHeader(column: Column<TableFeatures, Payment>, label: string, position: 'start' | 'end') {
  const isPinned = column.getIsPinned()

  return h(B24Button, {
    color: 'air-tertiary-no-accent',
    label,
    size: 'sm',
    icon: isPinned ? 'i-bx24-outline-unpin' : 'i-bx24-outline-pin',
    class: '-mx-2.5 [--ui-btn-height:20px]',
    onClick() {
      column.pin(isPinned === position ? false : position)
    }
  })
}

const loading = ref(true)
const columnPinning = ref<ColumnPinningState>({
  start: ['pin', 'select'],
  end: ['actions']
})
const cellSelection = ref<CellSelectionState>([])

// The table reads its features and column defaults when it is created.
const features = computed(() => ({
  ...(virtualize.value ? {} : { rowPaginationFeature, paginatedRowModel: createPaginatedRowModel() }),
  ...(cellSelectable.value ? { cellSelectionFeature } : {})
}))
const tableKey = computed(() => [virtualize.value, cellSelectable.value, resizable.value].join('-'))

function optionItem(label: string, model: Ref<boolean>, disabled = false) {
  return {
    label,
    type: 'checkbox' as const,
    checked: model.value,
    disabled,
    onUpdateChecked(checked: boolean) {
      model.value = checked
    },
    onSelect(event: Event) {
      event.preventDefault()
    }
  }
}

const optionItems = computed(() => [
  optionItem('Virtualize', virtualize),
  optionItem('Cell selection', cellSelectable),
  optionItem('Resizable', resizable),
  optionItem('Resize on end', resizeOnEnd, !resizable.value)
])

const pagination = ref({
  pageIndex: 0,
  pageSize: 50
})

function addElement() {
  const maxId = Math.max(...data.value.map(item => Number(item.id)))
  data.value = [makeData(maxId + 1), ...data.value]
}

function randomize() {
  data.value = [...data.value].sort(() => Math.random() - 0.5)
}

const rowSelection = ref<RowSelectionState>({})

function onSelect(_event: Event, row: TableRow<Payment>) {
  row.toggleSelected()
}

const contextmenuRow = shallowRef<TableRow<Payment> | null>(null)
const contextmenuItems = computed(() => contextmenuRow.value ? getRowItems(contextmenuRow.value) : [])

function onContextmenu(e: Event, row: TableRow<Payment>) {
  contextmenuRow.value = row
}

const popoverOpen = ref(false)
const popoverOpenDebounced = refDebounced(popoverOpen, 1)
const popoverAnchor = ref({ x: 0, y: 0 })
const popoverRow = shallowRef<TableRow<Payment> | null>(null)

const reference = computed(() => ({
  getBoundingClientRect: () =>
    ({
      width: 0,
      height: 0,
      left: popoverAnchor.value.x,
      right: popoverAnchor.value.x,
      top: popoverAnchor.value.y,
      bottom: popoverAnchor.value.y,
      ...popoverAnchor.value
    } as DOMRect)
}))

function onHover(_e: Event, row: TableRow<Payment> | null) {
  popoverRow.value = row

  popoverOpen.value = !!row
}

onMounted(() => {
  setTimeout(() => {
    loading.value = false
  }, 1300)
})
</script>

<template>
  <PlaygroundPage :b24ui="{ root: 'backdrop-blur-none' }">
    <template #controls>
      <B24DropdownMenu :items="optionItems" :content="{ align: 'start' }">
        <B24Button label="Options" color="air-secondary-accent-1" use-dropdown size="xs" />
      </B24DropdownMenu>

      <B24Input
        :model-value="(table?.tableApi?.getColumn('email')?.getFilterValue() as string)"
        class="min-w-44 w-44"
        placeholder="Filter emails..."
        size="xs"
        @update:model-value="table?.tableApi?.getColumn('email')?.setFilterValue($event)"
      />

      <B24Button color="air-primary-copilot" label="Randomize" size="xs" @click="randomize" />
      <B24Button color="air-primary" label="Add element" size="xs" @click="addElement" />

      <B24DropdownMenu
        :items="table?.tableApi?.getAllColumns().filter(column => column.getCanHide()).map(column => ({
          label: upperFirst(column.id),
          type: 'checkbox' as const,
          checked: column.getIsVisible(),
          onUpdateChecked(checked: boolean) {
            table?.tableApi?.getColumn(column.id)?.toggleVisibility(!!checked)
          },
          onSelect(e: Event) {
            e.preventDefault()
          }
        }))"
        :content="{ align: 'end' }"
      >
        <B24Button
          label="Columns"
          color="air-secondary-accent-1"
          use-dropdown
          class="ms-auto"
          size="xs"
        />
      </B24DropdownMenu>
    </template>

    <template #default="{ cardVariant, cardBorderClass }">
      <B24Card
        :variant="cardVariant"
        :class="[cardBorderClass, 'flex-1 w-full  max-h-[calc(100vh-7rem)]']"
        :b24ui="{
          body: 'p-0 sm:px-0 sm:py-0',
          footer: 'p-[12px] px-[14px] py-[14px] sm:px-[14px] sm:py-[14px] text-(length:--ui-font-size-xs) text-legend'
        }"
      >
        <B24ContextMenu :items="contextmenuItems">
          <B24Table
            ref="table"
            :key="tableKey"
            v-model:row-pinning="rowPinning"
            v-model:column-pinning="columnPinning"
            v-model:row-selection="rowSelection"
            v-model:cell-selection="cellSelection"
            v-model:pagination="pagination"
            :data="data"
            :columns="columns"
            :get-row-id="(row: Payment) => row.id"
            :loading="loading"
            :virtualize="virtualize"
            :features="features"
            :default-column="{ enableResizing: resizable }"
            :options="{ columnResizeMode: resizeOnEnd ? 'onEnd' : 'onChange' }"
            :b24ui="{
              tr: virtualize ? undefined : 'divide-x divide-(--ui-color-design-outline-content-divider)',
              td: resizable ? 'truncate [&>div]:truncate' : undefined
            }"
            sticky
            class="h-[380px]"
            :on-select="cellSelectable ? undefined : onSelect"
            @contextmenu="onContextmenu"
            @pointermove="(ev: PointerEvent) => {
              popoverAnchor.x = ev.clientX
              popoverAnchor.y = ev.clientY
            }"
            @hover="onHover"
          >
            <template #expanded="{ row }">
              <pre>{{ row.original }}</pre>
            </template>
          </B24Table>
        </B24ContextMenu>

        <B24Popover :content="{ side: 'top', sideOffset: 16, updatePositionStrategy: 'always' }" :open="popoverOpenDebounced" :reference="reference">
          <template #content>
            <ProseP class="p-4">
              {{ popoverRow?.original?.id || '?' }}
            </ProseP>
          </template>
        </B24Popover>

        <template #footer>
          <div class="flex items-center justify-between gap-3">
            <div class="text-(length:--ui-font-size-sm) text-description">
              {{ table?.tableApi?.getFilteredSelectedRowModel().rows.length || 0 }} of
              {{ table?.tableApi?.getFilteredRowModel().rows.length || 0 }} row(s) selected.
              <template v-if="cellSelectable">
                {{ table?.tableApi?.getSelectedCellCount?.() || 0 }} cell(s) selected.
              </template>
            </div>

            <div class="flex items-center gap-1.5">
              <B24Pagination
                :disabled="!!virtualize"
                :page="pagination.pageIndex + 1"
                :items-per-page="pagination.pageSize"
                :total="table?.tableApi?.getFilteredRowModel().rows.length || 0"
                @update:page="(p: number) => table?.tableApi?.setPageIndex(p - 1)"
              />
            </div>
          </div>
        </template>
      </B24Card>
    </template>
  </PlaygroundPage>
</template>
