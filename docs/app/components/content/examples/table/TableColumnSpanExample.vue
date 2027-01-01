<script setup lang="ts">
import type { TableColumn } from '@bxshefby/b24ui-nuxt'
import { cellSpanningFeature } from '@tanstack/vue-table'

type Product = {
  category: string
  name: string
  price: number
  stock: number
  total?: boolean
}

const data = ref<Product[]>([
  { category: 'Электроника', name: 'Ноутбук', price: 999, stock: 45 },
  { category: 'Электроника', name: 'Телефон', price: 699, stock: 120 },
  { category: 'Электроника', name: 'Планшет', price: 499, stock: 78 },
  { category: 'Одежда', name: 'Футболка', price: 29, stock: 200 },
  { category: 'Одежда', name: 'Джинсы', price: 59, stock: 150 },
  { category: 'Итого', name: '', price: 2285, stock: 593, total: true }
])

const features = { cellSpanningFeature }

const columns: TableColumn<Product>[] = [{
  accessorKey: 'category',
  header: 'Категория',
  spanRows: true,
  spanColumns: ({ row }) => row.original.total ? 2 : 1,
  meta: { class: { td: 'font-medium align-middle border-e border-default' } }
}, {
  accessorKey: 'name',
  header: 'Имя'
}, {
  accessorKey: 'price',
  header: 'Цена',
  meta: {
    class: {
      th: 'text-end',
      td: 'text-end'
    }
  },
  cell: ({ row }) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD'
    }).format(row.getValue('price'))
  }
}, {
  accessorKey: 'stock',
  header: 'Остаток',
  meta: {
    class: {
      th: 'text-end',
      td: 'text-end'
    }
  }
}]
</script>

<template>
  <B24Table :data="data" :columns="columns" :features="features" class="flex-1" />
</template>
