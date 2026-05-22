<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import AppBreadcrumb from '../components/AppBreadcrumb.vue'
import CategorySidebar from '../components/CategorySidebar.vue'
import ProductGrid from '../components/ProductGrid.vue'
import AppPagination from '../components/AppPagination.vue'
import { products } from '../data/products.js'

const route = useRoute()
const currentPage = ref(1)
const pageSize = 20

const filteredProducts = computed(() => {
  let list = [...products]
  const q = route.query.q?.toString().toLowerCase()
  const category = route.query.category?.toString()

  if (q) {
    list = list.filter(
      (p) =>
        p.title.toLowerCase().includes(q) ||
        p.sku.toLowerCase().includes(q)
    )
  }
  if (category) {
    list = list.filter((p) => p.category === category)
  }
  return list
})

const paginatedProducts = computed(() => {
  const start = (currentPage.value - 1) * pageSize
  return filteredProducts.value.slice(start, start + pageSize)
})

const totalPages = computed(() =>
  Math.max(1, Math.ceil(filteredProducts.value.length / pageSize))
)

watch(() => route.query, () => {
  currentPage.value = 1
})
</script>

<template>
  <div class="page">
    <AppBreadcrumb :items="[
      { label: '首页', to: '/' },
      { label: '所有商品', to: null },
      ...(route.query.category ? [{ label: route.query.category, to: null }] : []),
    ]" />

    <main class="page__main">
      <div class="page__content">
        <CategorySidebar />
        <div class="page__products">
          <ProductGrid
            :products="paginatedProducts"
            :total="filteredProducts.length"
          />
          <AppPagination
            v-model:current-page="currentPage"
            :total-pages="totalPages"
          />
        </div>
      </div>
    </main>
  </div>
</template>

<style scoped>
.page {
  flex: 1;
  background: var(--color-bg);
}

.page__main {
  max-width: var(--max-width);
  margin: 0 auto;
  padding: 0 24px;
}

.page__content {
  display: flex;
  gap: 24px;
  align-items: flex-start;
}

.page__products {
  flex: 1;
  min-width: 0;
}

@media (max-width: 768px) {
  .page__content {
    flex-direction: column;
  }
}
</style>
