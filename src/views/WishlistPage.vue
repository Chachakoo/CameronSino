<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import batteryImg from '../assets/images/product-battery.svg'
import phoneImg from '../assets/images/product-phone.svg'
import { useCartStore } from '../stores/cart.js'
import { useWishlistStore } from '../stores/wishlist.js'
import { useUiStore } from '../stores/ui.js'

const router = useRouter()
const cart = useCartStore()
const wishlist = useWishlistStore()
const ui = useUiStore()

const notifyEmail = ref('')
const activeNotifyId = ref(null)

const title =
  '6200mAh Replacement Battery for AGM Glory G1, Glory G1 Pro SE, Glory Pro'

const wishlistItems = [
  { id: 'w1', sku: 'CS-AGL100SL', title, price: 39.99, status: 'inStock', imageType: 'battery' },
  { id: 'w2', sku: 'CS-AGL100SL', title, price: 39.99, status: 'inStock', imageType: 'phone' },
  { id: 'w3', sku: 'CS-AGL100SL', title, price: 39.99, status: 'inStock', imageType: 'battery' },
  { id: 'w4', sku: 'CS-AGL100SL', title, price: 39.99, status: 'inStock', imageType: 'phone' },
  { id: 'w5', sku: 'CS-AGL100SL', title, price: 39.99, status: 'outOfStock', imageType: 'battery' },
  { id: 'w6', sku: 'CS-AGL100SL', title, price: 39.99, status: 'discontinued', imageType: 'phone' },
]

const statusMap = {
  inStock: { label: '有货', class: 'badge--success' },
  outOfStock: { label: '缺货', class: 'badge--danger' },
  discontinued: { label: '已下架', class: 'badge--disabled' },
}

function getImage(item) {
  return item.imageType === 'phone' ? phoneImg : batteryImg
}

function removeItem(id) {
  wishlist.remove(Number(id.replace('w', '')) || id)
  ui.showToast('已从心愿单移除')
}

function addToCart(item) {
  if (item.status !== 'inStock') return
  cart.addItem({ ...item, id: Number(String(item.id).replace('w', '')) || 1 })
  ui.showToast('已加入购物车')
}

function submitNotify(item) {
  if (!notifyEmail.value.trim()) {
    ui.showToast('请输入你的邮箱', 'info')
    return
  }
  ui.showToast('已订阅到货通知')
  activeNotifyId.value = null
  notifyEmail.value = ''
}

function goDetail(item) {
  router.push('/products/1')
}
</script>

<template>
  <div class="wishlist">
    <main class="wishlist__main">
      <div class="wishlist__grid">
        <div
          v-for="item in wishlistItems"
          :key="item.id"
          class="wishlist-card"
          :class="{ 'wishlist-card--disabled': item.status === 'discontinued' }"
          @click="goDetail(item)"
        >
          <!-- 悬浮操作 -->
          <div class="wishlist-card__actions">
            <button
              class="wishlist-card__delete"
              type="button"
              aria-label="删除"
              @click.stop="removeItem(item.id)"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <polyline points="3 6 5 6 21 6"/>
                <path d="M19 6v14a2 2 0 01-2 2H7a2 2 0 01-2-2V6m3 0V4a2 2 0 012-2h4a2 2 0 012 2v2"/>
              </svg>
            </button>
            <button
              v-if="item.status === 'inStock'"
              class="wishlist-card__cart"
              type="button"
              aria-label="加入购物车"
              @click.stop="addToCart(item)"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <circle cx="9" cy="21" r="1"/>
                <circle cx="20" cy="21" r="1"/>
                <path d="M1 1h4l2.68 13.39a2 2 0 002 1.61h9.72a2 2 0 002-1.61L23 6H6"/>
              </svg>
            </button>
            <button
              v-else-if="item.status === 'outOfStock'"
              class="wishlist-card__cart wishlist-card__cart--notify"
              type="button"
              aria-label="到货通知"
              @click.stop="activeNotifyId = item.id"
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/>
                <polyline points="22,6 12,13 2,6"/>
              </svg>
            </button>
          </div>

          <div class="wishlist-card__image">
            <span class="wishlist-card__badge" :class="statusMap[item.status].class">
              {{ statusMap[item.status].label }}
            </span>
            <img :src="getImage(item)" :alt="item.title" />
          </div>

          <div class="wishlist-card__body">
            <p class="wishlist-card__sku">{{ item.sku }}</p>
            <p class="wishlist-card__title">{{ item.title }}</p>
            <p class="wishlist-card__price">${{ item.price.toFixed(2) }}</p>
          </div>

          <!-- 缺货通知浮层 -->
          <div
            v-if="item.status === 'outOfStock' && activeNotifyId === item.id"
            class="wishlist-card__notify"
            @click.stop
          >
            <p class="wishlist-card__notify-title">到货通知我</p>
            <input
              v-model="notifyEmail"
              type="email"
              placeholder="请输入你的邮箱"
              @keyup.enter="submitNotify(item)"
            />
            <button type="button" @click="submitNotify(item)">提交</button>
          </div>
        </div>
      </div>

      <div class="wishlist__login-bar">
        <router-link to="/" class="wishlist__login-btn">立即注册或登录</router-link>
      </div>
    </main>
  </div>
</template>

<style scoped>
.wishlist {
  flex: 1;
  background: var(--color-bg);
}

.wishlist__main {
  max-width: var(--max-width);
  margin: 0 auto;
  padding: 48px 24px 64px;
}

.wishlist__grid {
  display: flex;
  flex-wrap: wrap;
  gap: 20px;
}

.wishlist-card {
  width: 223px;
  height: 356px;
  background: var(--color-white);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  overflow: hidden;
  position: relative;
  cursor: pointer;
  display: flex;
  flex-direction: column;
  transition: box-shadow 0.2s;
}

.wishlist-card:hover {
  box-shadow: var(--shadow-card);
}

.wishlist-card--disabled {
  opacity: 0.6;
}

.wishlist-card--disabled .wishlist-card__price {
  color: var(--color-text-muted);
}

.wishlist-card__actions {
  position: absolute;
  top: 8px;
  right: 8px;
  z-index: 2;
  display: flex;
  flex-direction: column;
  gap: 6px;
  opacity: 0;
  transition: opacity 0.2s;
}

.wishlist-card:hover .wishlist-card__actions {
  opacity: 1;
}

.wishlist-card__delete,
.wishlist-card__cart {
  width: 30px;
  height: 30px;
  border-radius: 50%;
  border: none;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  background: rgba(255, 255, 255, 0.95);
  color: var(--color-text-secondary);
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.12);
}

.wishlist-card__cart {
  background: var(--color-primary);
  color: var(--color-white);
}

.wishlist-card__cart--notify {
  background: var(--color-danger);
}

.wishlist-card__image {
  position: relative;
  height: 200px;
  background: #f8f9fb;
  display: flex;
  align-items: center;
  justify-content: center;
}

.wishlist-card__badge {
  position: absolute;
  top: 10px;
  left: 10px;
  font-size: 12px;
  color: var(--color-white);
  padding: 2px 10px;
  border-radius: var(--radius-sm);
}

.badge--success { background: var(--color-success); }
.badge--danger { background: var(--color-danger); }
.badge--disabled { background: var(--color-disabled); }

.wishlist-card__image img {
  width: 100%;
  height: 100%;
  object-fit: contain;
  padding: 10px;
}

.wishlist-card__body {
  padding: 12px 14px;
  flex: 1;
}

.wishlist-card__sku {
  font-size: 12px;
  color: var(--color-text-muted);
  margin: 0 0 4px;
}

.wishlist-card__title {
  font-size: 13px;
  color: var(--color-text);
  line-height: 1.5;
  margin: 0 0 10px;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.wishlist-card__price {
  font-size: 18px;
  font-weight: 700;
  color: var(--color-primary);
  margin: 0;
}

.wishlist-card__notify {
  position: absolute;
  inset: 0;
  background: rgba(255, 255, 255, 0.96);
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 20px;
  gap: 12px;
  z-index: 3;
}

.wishlist-card__notify-title {
  font-size: 14px;
  font-weight: 500;
  color: var(--color-text);
  margin: 0;
}

.wishlist-card__notify input {
  width: 100%;
  padding: 10px 12px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  font-size: 13px;
  box-sizing: border-box;
  outline: none;
}

.wishlist-card__notify button {
  background: var(--color-primary);
  color: var(--color-white);
  border: none;
  padding: 8px 24px;
  border-radius: var(--radius-pill);
  font-size: 13px;
  cursor: pointer;
}

.wishlist__login-bar {
  margin-top: 40px;
  text-align: center;
}

.wishlist__login-btn {
  display: inline-block;
  background: var(--color-primary);
  color: var(--color-white);
  text-decoration: none;
  padding: 12px 32px;
  border-radius: var(--radius-pill);
  font-size: 14px;
}
</style>
