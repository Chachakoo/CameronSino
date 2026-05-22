<script setup>
import { useRouter } from 'vue-router'

defineProps({
  items: {
    type: Array,
    default: () => [
      { label: '首页', to: '/' },
      { label: '购物车', to: '/cart' },
      { label: '结算', to: null },
    ],
  },
})

const router = useRouter()

function go(item) {
  if (item.to) router.push(item.to)
}
</script>

<template>
  <div class="checkout-crumb">
    <div class="checkout-crumb__inner">
      <template v-for="(item, i) in items" :key="i">
        <span v-if="i > 0" class="checkout-crumb__sep">/</span>
        <span
          class="checkout-crumb__item"
          :class="{ 'checkout-crumb__item--link': item.to, 'checkout-crumb__item--active': !item.to }"
          @click="go(item)"
        >{{ item.label }}</span>
      </template>
    </div>
  </div>
</template>

<style scoped>
.checkout-crumb {
  background: var(--color-white);
  border-bottom: 1px solid var(--color-border);
}

.checkout-crumb__inner {
  max-width: var(--max-width);
  margin: 0 auto;
  padding: 16px 24px;
  font-size: 12px;
  color: var(--color-link);
}

.checkout-crumb__sep {
  margin: 0 8px;
  color: var(--color-text-muted);
}

.checkout-crumb__item--link {
  cursor: pointer;
}

.checkout-crumb__item--link:hover {
  text-decoration: underline;
}

.checkout-crumb__item--active {
  color: var(--color-text);
}
</style>
