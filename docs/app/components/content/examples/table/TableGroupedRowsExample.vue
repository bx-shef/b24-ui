<script setup lang="ts">
import { resolveComponent } from 'vue'
import type { TableColumn } from '@bxshefby/b24ui-nuxt'
import { aggregationFn_count, aggregationFn_max, aggregationFn_uniqueCount, columnGroupingFeature, createGroupedRowModel, rowAggregationFeature } from '@tanstack/vue-table'

const B24Badge = resolveComponent('B24Badge')

type Account = {
  id: string
  name: string
}

type PaymentStatus = 'paid' | 'failed' | 'refunded'

type Payment = {
  id: string
  date: string
  status: PaymentStatus
  email: string
  amount: number
  account: Account
}

const getColorByStatus = (status: PaymentStatus) => {
  return {
    paid: 'air-primary-success' as const,
    failed: 'air-primary-alert' as const,
    refunded: 'air-primary' as const
  }[status]
}

const data = ref<Payment[]>([
  {
    id: '4600',
    date: '2024-03-11T15:30:00',
    status: 'paid',
    email: 'james.anderson@example.com',
    amount: 594,
    account: {
      id: '1',
      name: 'Аккаунт 1'
    }
  },
  {
    id: '4599',
    date: '2024-03-11T10:10:00',
    status: 'failed',
    email: 'mia.white@example.com',
    amount: 276,
    account: {
      id: '2',
      name: 'Аккаунт 2'
    }
  },
  {
    id: '4598',
    date: '2024-03-11T08:50:00',
    status: 'refunded',
    email: 'william.brown@example.com',
    amount: 315,
    account: {
      id: '1',
      name: 'Аккаунт 1'
    }
  },
  {
    id: '4597',
    date: '2024-03-10T19:45:00',
    status: 'paid',
    email: 'emma.davis@example.com',
    amount: 529,
    account: {
      id: '2',
      name: 'Аккаунт 2'
    }
  },
  {
    id: '4596',
    date: '2024-03-10T15:55:00',
    status: 'paid',
    email: 'ethan.harris@example.com',
    amount: 639,
    account: {
      id: '1',
      name: 'Аккаунт 1'
    }
  }
])

function formatDate(date: Date) {
  return date.toLocaleString('en-US', {
    day: 'numeric',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
    timeZone: 'UTC'
  })
}

function formatAmount(amount: number) {
  return new Intl.NumberFormat('en-US', { style: 'currency', currency: 'EUR' }).format(amount)
}

const columns: TableColumn<Payment>[] = [
  {
    id: 'title',
    header: 'Элемент'
  },
  {
    id: 'account_id',
    accessorKey: 'account.id'
  },
  {
    accessorKey: 'id',
    header: '#',
    cell: ({ row }) => `#${row.getValue('id')}`,
    aggregationFn: aggregationFn_count,
    aggregatedCell: ({ getValue }) => `Записей: ${getValue()}`
  },
  {
    id: 'date',
    accessorFn: row => new Date(row.date),
    header: 'Дата',
    cell: ({ getValue }) => formatDate(getValue() as Date),
    aggregationFn: aggregationFn_max,
    aggregatedCell: ({ getValue }) => formatDate(getValue() as Date)
  },
  {
    accessorKey: 'status',
    header: 'Статус'
  },
  {
    accessorKey: 'email',
    header: 'Email',
    meta: {
      class: {
        td: 'w-full'
      }
    },
    aggregationFn: aggregationFn_uniqueCount,
    aggregatedCell: ({ getValue }) => `Клиентов: ${getValue()}`
  },
  {
    accessorKey: 'amount',
    header: 'Сумма',
    meta: {
      class: {
        th: 'text-end',
        td: 'text-end font-medium'
      }
    },
    cell: ({ getValue }) => formatAmount(getValue() as number),
    aggregationFn: 'sum',
    aggregatedCell: ({ getValue }) => formatAmount(getValue() as number)
  }
]

const features = { columnGroupingFeature, rowAggregationFeature, groupedRowModel: createGroupedRowModel() }
</script>

<template>
  <B24Table
    :data="data"
    :columns="columns"
    :grouping="['account_id', 'status']"
    :features="features"
    :options="{ groupedColumnMode: 'remove' }"
    :b24ui="{ root: 'min-w-full' }"
  >
    <template #title-cell="{ row }">
      <div v-if="row.getIsGrouped()" class="flex items-center">
        <span
          class="inline-block"
          :style="{ width: `calc(${row.depth} * 1rem)` }"
        />

        <B24Button
          class="me-2"
          size="xs"
          :icon="row.getIsExpanded() ? 'i-bx24-outline-minus-l' : 'i-bx24-outline-plus-l'"
          :aria-label="row.getIsExpanded() ? 'Свернуть группу' : 'Развернуть группу'"
          :aria-expanded="row.getIsExpanded()"
          @click="row.toggleExpanded()"
        />
        <strong v-if="row.groupingColumnId === 'account_id'">{{
          row.original.account.name
        }}</strong>
        <B24Badge
          v-else-if="row.groupingColumnId === 'status'"
          :color="getColorByStatus(row.original.status)"
          class="capitalize"
        >
          {{ row.original.status }}
        </B24Badge>
      </div>
    </template>
  </B24Table>
</template>
