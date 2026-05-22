<script setup>
import ProductCard from './ProductCard.vue'

defineProps({
  products: {
    type: Array,
    required: true,
  },
})
</script>

<template>
  <div class="product-grid-wrap">
    <div class="product-grid__toolbar">
      <div class="product-grid__sort">
        <span>默认排序</span>
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
          <path d="M7 15l5 5 5-5"/>
          <path d="M7 9l5-5 5 5"/>
        </svg>
      </div>
    </div>

    <div class="product-grid">
      <ProductCard
        v-for="product in products"
        :key="product.id"
        :product="product"
      />
    </div>
  </div>
</template>

<style scoped>
.product-grid-wrap {
  flex: 1;
  min-width: 0;
}

.product-grid__toolbar {
  display: flex;
  justify-content: flex-end;
  margin-bottom: 16px;
}

.product-grid__sort {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 14px;
  color: var(--color-text-secondary);
  cursor: pointer;
  padding: 4px 0;
  background: transparent;
  border: none;
}

.product-grid {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 16px;
}

@media (max-width: 1200px) {
  .product-grid {
    grid-template-columns: repeat(4, 1fr);
  }
}

@media (max-width: 992px) {
  .product-grid {
    grid-template-columns: repeat(3, 1fr);
  }
}

@media (max-width: 768px) {
  .product-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}
</style>
