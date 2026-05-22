<script setup>
import { computed } from 'vue'
import { useCheckoutStore } from '../../stores/checkout.js'
import batteryImg from '../../assets/images/product-battery.svg'
import phoneImg from '../../assets/images/product-phone.svg'

const checkout = useCheckoutStore()

const props = defineProps({
  showShipping: { type: Boolean, default: false },
  showTax: { type: Boolean, default: false },
})

const shippingText = computed(() => {
  if (!props.showShipping) return '—'
  if (checkout.shippingCost === 0) return 'Free'
  return `$${checkout.shippingCost.toFixed(2)}`
})
</script>

<template>
  <aside class="order-summary">
    <h2 class="order-summary__title">订单摘要</h2>

    <div v-for="item in checkout.checkoutDemoItems" :key="item.id" class="order-summary__item">
      <div class="order-summary__thumb">
        <img :src="item.imageType === 'phone' ? phoneImg : batteryImg" :alt="item.name" />
      </div>
      <div class="order-summary__info">
        <p class="order-summary__name">{{ item.name }}</p>
        <p class="order-summary__sku">型号: {{ item.sku }}</p>
        <div class="order-summary__meta">
          <span class="order-summary__price">${{ item.price.toFixed(2) }}</span>
          <span class="order-summary__qty">x {{ item.quantity }}</span>
        </div>
      </div>
    </div>

    <div class="order-summary__rows">
      <div class="order-summary__row">
        <span>小计 （共 {{ checkout.itemCount }} 件）</span>
        <span>${{ checkout.subtotal.toFixed(2) }}</span>
      </div>
      <div class="order-summary__row">
        <span>运费</span>
        <span :class="{ 'order-summary__free': shippingText === 'Free' }">{{ shippingText }}</span>
      </div>
      <div v-if="showTax" class="order-summary__row">
        <span>税费</span>
        <span>${{ checkout.tax.toFixed(2) }}</span>
      </div>
      <div class="order-summary__divider"></div>
      <div class="order-summary__row order-summary__total">
        <span>总计</span>
        <span>${{ checkout.total.toFixed(2) }}</span>
      </div>
    </div>
  </aside>
</template>

<style scoped>
.order-summary {
  width: 473px;
  flex-shrink: 0;
  position: sticky;
  top: 24px;
}

.order-summary__title {
  font-size: 20px;
  font-weight: 400;
  color: var(--color-text);
  margin: 0 0 20px;
  line-height: 28px;
}

.order-summary__item {
  display: flex;
  gap: 12px;
  margin-bottom: 16px;
}

.order-summary__thumb {
  width: 96px;
  height: 96px;
  background: var(--color-white);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  overflow: hidden;
  flex-shrink: 0;
}

.order-summary__thumb img {
  width: 100%;
  height: 100%;
  object-fit: contain;
  padding: 6px;
}

.order-summary__info {
  flex: 1;
  min-width: 0;
}

.order-summary__name {
  font-size: 14px;
  color: var(--color-text);
  margin: 0 0 4px;
  line-height: 1.4;
}

.order-summary__sku {
  font-size: 12px;
  color: var(--color-text-muted);
  margin: 0 0 8px;
}

.order-summary__meta {
  display: flex;
  justify-content: space-between;
  font-size: 14px;
}

.order-summary__price {
  color: var(--color-text);
  font-weight: 500;
}

.order-summary__qty {
  color: var(--color-text-muted);
}

.order-summary__rows {
  margin-top: 24px;
}

.order-summary__row {
  display: flex;
  justify-content: space-between;
  font-size: 14px;
  color: var(--color-text-secondary);
  margin-bottom: 12px;
}

.order-summary__free {
  color: var(--color-success);
}

.order-summary__divider {
  height: 1px;
  background: var(--color-border);
  margin: 16px 0;
}

.order-summary__total {
  font-size: 16px;
  font-weight: 600;
  color: var(--color-text);
}

.order-summary__total span:last-child {
  font-size: 20px;
  color: var(--color-text);
}
</style>
