<script setup>
import { computed } from 'vue'
import { useRouter } from 'vue-router'
import batteryImg from '../assets/images/product-battery.svg'
import phoneImg from '../assets/images/product-phone.svg'
import { useCartStore } from '../stores/cart.js'
import { useWishlistStore } from '../stores/wishlist.js'
import { useUiStore } from '../stores/ui.js'

const props = defineProps({
  product: { type: Object, required: true },
})

const router = useRouter()
const cart = useCartStore()
const wishlist = useWishlistStore()
const ui = useUiStore()

const statusConfig = {
  inStock: { label: '有货', class: 'badge--success' },
  outOfStock: { label: '缺货', class: 'badge--danger' },
  discontinued: { label: '已下架', class: 'badge--disabled' },
}

const badge = computed(() => statusConfig[props.product.status])
const imageSrc = computed(() => (props.product.imageType === 'phone' ? phoneImg : batteryImg))
const isDiscontinued = computed(() => props.product.status === 'discontinued')
const isWishlisted = computed(() => wishlist.isWishlisted(props.product.id))

function goDetail() {
  router.push(`/products/${props.product.id}`)
}

function onCartClick(e) {
  e.stopPropagation()
  if (props.product.status === 'inStock') {
    cart.addItem(props.product)
    ui.showToast('已加入购物车')
  }
}

function onMailClick(e) {
  e.stopPropagation()
  ui.openNotify(props.product)
}

function onWishlistClick(e) {
  e.stopPropagation()
  const added = wishlist.toggle(props.product.id)
  ui.showToast(added ? '已加入心愿单' : '已从心愿单移除')
}
</script>

<template>
  <div
    class="product-card"
    :class="{ 'product-card--disabled': isDiscontinued }"
    @click="goDetail"
  >
    <button
      class="product-card__wishlist"
      :class="{ 'product-card__wishlist--active': isWishlisted }"
      type="button"
      aria-label="心愿单"
      @click="onWishlistClick"
    >
      <svg width="16" height="16" viewBox="0 0 24 24" :fill="isWishlisted ? 'currentColor' : 'none'" stroke="currentColor" stroke-width="2">
        <path d="M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z"/>
      </svg>
    </button>

    <div class="product-card__image-wrap">
      <span class="product-card__badge" :class="badge.class">{{ badge.label }}</span>
      <img :src="imageSrc" :alt="product.title" class="product-card__image" />
    </div>

    <div class="product-card__body">
      <p class="product-card__sku">{{ product.sku }}</p>
      <h3 class="product-card__title">{{ product.title }}</h3>

      <div class="product-card__footer">
        <span class="product-card__price">${{ product.price.toFixed(2) }}</span>

        <button
          v-if="product.status === 'inStock'"
          class="product-card__btn product-card__btn--cart"
          type="button"
          aria-label="加入购物车"
          @click="onCartClick"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="9" cy="21" r="1"/>
            <circle cx="20" cy="21" r="1"/>
            <path d="M1 1h4l2.68 13.39a2 2 0 002 1.61h9.72a2 2 0 002-1.61L23 6H6"/>
          </svg>
        </button>

        <button
          v-else-if="product.status === 'outOfStock'"
          class="product-card__btn product-card__btn--mail"
          type="button"
          aria-label="到货通知"
          @click="onMailClick"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/>
            <polyline points="22,6 12,13 2,6"/>
          </svg>
        </button>
      </div>
    </div>
  </div>
</template>

<style scoped>
.product-card {
  background: var(--color-white);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  overflow: hidden;
  transition: box-shadow 0.25s, transform 0.25s;
  display: flex;
  flex-direction: column;
  cursor: pointer;
  position: relative;
}

.product-card:hover {
  box-shadow: 0 4px 16px rgba(0, 102, 204, 0.12);
  transform: translateY(-2px);
}

.product-card--disabled {
  opacity: 0.65;
}

.product-card--disabled:hover {
  transform: none;
}

.product-card__wishlist {
  position: absolute;
  top: 10px;
  right: 10px;
  z-index: 2;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  border: none;
  background: rgba(255, 255, 255, 0.9);
  color: var(--color-text-muted);
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  opacity: 0;
  transition: opacity 0.2s, color 0.2s, transform 0.2s;
}

.product-card:hover .product-card__wishlist {
  opacity: 1;
}

.product-card__wishlist--active {
  opacity: 1;
  color: var(--color-danger);
}

.product-card__image-wrap {
  position: relative;
  aspect-ratio: 1;
  background: #f8f9fb;
  display: flex;
  align-items: center;
  justify-content: center;
}

.product-card__badge {
  position: absolute;
  top: 10px;
  left: 10px;
  z-index: 1;
  font-size: 12px;
  color: var(--color-white);
  padding: 2px 10px;
  border-radius: var(--radius-sm);
}

.badge--success { background: var(--color-success); }
.badge--danger { background: var(--color-danger); }
.badge--disabled { background: var(--color-disabled); }

.product-card__image {
  width: 100%;
  height: 100%;
  object-fit: contain;
  padding: 8px;
  transition: transform 0.3s;
}

.product-card:hover .product-card__image {
  transform: scale(1.03);
}

.product-card__body {
  padding: 12px 14px 14px;
  flex: 1;
  display: flex;
  flex-direction: column;
}

.product-card__sku {
  font-size: 12px;
  color: var(--color-text-muted);
  margin: 0 0 4px;
}

.product-card__title {
  font-size: 13px;
  font-weight: 400;
  color: var(--color-text);
  line-height: 1.5;
  margin: 0 0 12px;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  flex: 1;
}

.product-card__footer {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.product-card__price {
  font-size: 18px;
  font-weight: 700;
  color: var(--color-primary);
}

.product-card--disabled .product-card__price {
  color: var(--color-text-muted);
}

.product-card__btn {
  width: 36px;
  height: 36px;
  border: none;
  border-radius: var(--radius-sm);
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  color: var(--color-white);
  transition: transform 0.2s;
}

.product-card__btn:active {
  transform: scale(0.92);
}

.product-card__btn--cart { background: var(--color-primary); }
.product-card__btn--mail { background: var(--color-danger); }
</style>
