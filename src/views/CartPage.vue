<script setup>
import { useRouter } from 'vue-router'
import AppBreadcrumb from '../components/AppBreadcrumb.vue'
import { useCartStore } from '../stores/cart.js'
import { useUiStore } from '../stores/ui.js'
import batteryImg from '../assets/images/product-battery.svg'
import phoneImg from '../assets/images/product-phone.svg'

const router = useRouter()
const cart = useCartStore()
const ui = useUiStore()

function getImage(product) {
  return product.imageType === 'phone' ? phoneImg : batteryImg
}

function goCheckout() {
  if (!cart.items.length) {
    ui.showToast('购物车为空', 'info')
    return
  }
  router.push('/checkout')
}
</script>

<template>
  <div class="cart-page">
    <AppBreadcrumb />

    <main class="cart-page__main">
      <h1 class="cart-page__title">购物车</h1>

      <div v-if="!cart.items.length" class="cart-empty">
        <svg width="64" height="64" viewBox="0 0 24 24" fill="none" stroke="#ccc" stroke-width="1.5">
          <circle cx="9" cy="21" r="1"/>
          <circle cx="20" cy="21" r="1"/>
          <path d="M1 1h4l2.68 13.39a2 2 0 002 1.61h9.72a2 2 0 002-1.61L23 6H6"/>
        </svg>
        <p>购物车是空的</p>
        <router-link to="/products" class="cart-empty__link">去逛逛 →</router-link>
      </div>

      <div v-else class="cart-layout">
        <div class="cart-items">
          <div v-for="item in cart.items" :key="item.product.id" class="cart-item">
            <router-link :to="`/products/${item.product.id}`" class="cart-item__image">
              <img :src="getImage(item.product)" :alt="item.product.title" />
            </router-link>
            <div class="cart-item__info">
              <router-link :to="`/products/${item.product.id}`" class="cart-item__sku">
                {{ item.product.sku }}
              </router-link>
              <p class="cart-item__title">{{ item.product.title }}</p>
              <span class="cart-item__price">${{ item.product.price.toFixed(2) }}</span>
            </div>
            <div class="cart-item__qty">
              <button type="button" @click="cart.updateQuantity(item.product.id, item.quantity - 1)">−</button>
              <span>{{ item.quantity }}</span>
              <button type="button" @click="cart.updateQuantity(item.product.id, item.quantity + 1)">+</button>
            </div>
            <span class="cart-item__subtotal">
              ${{ (item.product.price * item.quantity).toFixed(2) }}
            </span>
            <button
              class="cart-item__remove"
              type="button"
              aria-label="删除"
              @click="cart.removeItem(item.product.id)"
            >×</button>
          </div>
        </div>

        <aside class="cart-summary">
          <h2>订单摘要</h2>
          <div class="cart-summary__row">
            <span>小计（共 {{ cart.count }} 件）</span>
            <span>${{ cart.subtotal.toFixed(2) }}</span>
          </div>
          <div class="cart-summary__row">
            <span>运费</span>
            <span class="cart-summary__free">免费</span>
          </div>
          <div class="cart-summary__divider"></div>
          <div class="cart-summary__row cart-summary__total">
            <span>总计</span>
            <span>${{ cart.total.toFixed(2) }}</span>
          </div>
          <button class="cart-summary__checkout" type="button" @click="goCheckout">
            去结算
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <polyline points="9 18 15 12 9 6"/>
            </svg>
          </button>
        </aside>
      </div>
    </main>
  </div>
</template>

<style scoped>
.cart-page {
  flex: 1;
  background: var(--color-bg);
}

.cart-page__main {
  max-width: var(--max-width);
  margin: 0 auto;
  padding: 24px 24px 64px;
}

.cart-page__title {
  font-size: 24px;
  margin: 0 0 24px;
}

.cart-empty {
  text-align: center;
  padding: 80px 24px;
  background: var(--color-white);
  border-radius: var(--radius-md);
}

.cart-empty p {
  color: var(--color-text-secondary);
  margin: 16px 0;
}

.cart-empty__link {
  color: var(--color-primary);
  text-decoration: none;
  font-weight: 500;
}

.cart-layout {
  display: flex;
  gap: 24px;
  align-items: flex-start;
}

.cart-items {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.cart-item {
  display: flex;
  align-items: center;
  gap: 16px;
  background: var(--color-white);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  padding: 16px;
  transition: box-shadow 0.2s;
}

.cart-item:hover {
  box-shadow: var(--shadow-card);
}

.cart-item__image {
  width: 80px;
  height: 80px;
  flex-shrink: 0;
  background: #f8f9fb;
  border-radius: var(--radius-sm);
  overflow: hidden;
}

.cart-item__image img {
  width: 100%;
  height: 100%;
  object-fit: contain;
}

.cart-item__info {
  flex: 1;
  min-width: 0;
}

.cart-item__sku {
  font-size: 12px;
  color: var(--color-text-muted);
  text-decoration: none;
}

.cart-item__title {
  font-size: 14px;
  margin: 4px 0 8px;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.cart-item__price {
  color: var(--color-primary);
  font-weight: 600;
}

.cart-item__qty {
  display: flex;
  align-items: center;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
}

.cart-item__qty button {
  width: 32px;
  height: 32px;
  border: none;
  background: #f5f5f5;
  cursor: pointer;
}

.cart-item__qty span {
  width: 40px;
  text-align: center;
  font-size: 14px;
}

.cart-item__subtotal {
  font-weight: 600;
  min-width: 72px;
  text-align: right;
}

.cart-item__remove {
  background: none;
  border: none;
  font-size: 22px;
  color: var(--color-text-muted);
  cursor: pointer;
  padding: 4px 8px;
  transition: color 0.2s;
}

.cart-item__remove:hover {
  color: var(--color-danger);
}

.cart-summary {
  width: 320px;
  flex-shrink: 0;
  background: var(--color-white);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  padding: 24px;
  position: sticky;
  top: 24px;
}

.cart-summary h2 {
  font-size: 18px;
  margin: 0 0 20px;
}

.cart-summary__row {
  display: flex;
  justify-content: space-between;
  font-size: 14px;
  color: var(--color-text-secondary);
  margin-bottom: 12px;
}

.cart-summary__free {
  color: var(--color-success);
}

.cart-summary__divider {
  height: 1px;
  background: var(--color-border);
  margin: 16px 0;
}

.cart-summary__total {
  font-size: 16px;
  font-weight: 600;
  color: var(--color-text);
  margin-bottom: 24px;
}

.cart-summary__total span:last-child {
  color: var(--color-primary);
  font-size: 20px;
}

.cart-summary__checkout {
  width: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  background: var(--color-primary);
  color: var(--color-white);
  border: none;
  padding: 14px;
  border-radius: var(--radius-md);
  font-size: 15px;
  font-weight: 600;
  cursor: pointer;
  transition: background 0.2s;
}

.cart-summary__checkout:hover {
  background: var(--color-primary-dark);
}

@media (max-width: 768px) {
  .cart-layout { flex-direction: column; }
  .cart-summary { width: 100%; position: static; }
}
</style>
