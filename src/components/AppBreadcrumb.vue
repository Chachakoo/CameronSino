<script setup>
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'

const props = defineProps({
  items: { type: Array, default: null },
})

const route = useRoute()
const router = useRouter()

const breadcrumbItems = computed(() => {
  if (props.items) return props.items

  const items = [{ label: '首页', to: '/' }]

  if (route.name === 'products') {
    items.push({ label: '所有商品', to: null })
  } else if (route.name === 'product-detail') {
    items.push({ label: '所有商品', to: '/products' })
    if (route.meta.product) {
      items.push({ label: route.meta.product.category, to: '/products' })
      items.push({ label: route.meta.product.subCategory, to: '/products' })
      items.push({ label: route.meta.product.sku, to: null })
    }
  } else if (route.name === 'cart') {
    items.push({ label: '购物车', to: null })
  } else if (route.name === 'wishlist') {
    items.push({ label: '心愿单', to: null })
  }

  return items
})

function onClick(item) {
  if (item.to) router.push(item.to)
}
</script>

<template>
  <div class="breadcrumb">
    <div class="breadcrumb__inner">
      <template v-for="(item, index) in breadcrumbItems" :key="index">
        <span v-if="index > 0" class="breadcrumb__sep">&gt;</span>
        <span
          class="breadcrumb__item"
          :class="{
            'breadcrumb__item--active': index === breadcrumbItems.length - 1,
            'breadcrumb__item--link': item.to,
          }"
          @click="onClick(item)"
        >
          {{ item.label }}
        </span>
      </template>
    </div>
  </div>
</template>

<style scoped>
.breadcrumb {
  background: var(--color-bg);
  padding: 12px 0;
}

.breadcrumb__inner {
  max-width: var(--max-width);
  margin: 0 auto;
  padding: 0 24px;
  font-size: 13px;
  color: var(--color-text-secondary);
}

.breadcrumb__sep {
  margin: 0 8px;
  color: var(--color-text-muted);
}

.breadcrumb__item--link {
  cursor: pointer;
  transition: color 0.2s;
}

.breadcrumb__item--link:hover {
  color: var(--color-primary);
}

.breadcrumb__item--active {
  color: var(--color-text);
}
</style>
