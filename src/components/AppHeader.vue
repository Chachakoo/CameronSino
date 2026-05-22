<script setup>
import { computed, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useCartStore } from '../stores/cart.js'
import { useWishlistStore } from '../stores/wishlist.js'
import { productTypes } from '../data/homeCategories.js'

const route = useRoute()
const router = useRouter()
const cart = useCartStore()
const wishlist = useWishlistStore()

const searchQuery = ref('')
const megaMenuOpen = ref(false)

const isHome = computed(() => route.meta.headerVariant === 'home')

const homeNavLinks = [
  { label: '所有商品', to: '/products' },
  { label: '按设备查找', to: '/products?tab=device' },
  { label: '品牌专区', to: '/products?tab=brand' },
  { label: '特价促销', to: '/products?tab=sale' },
  { label: '关于', to: '/products' },
  { label: '定制', to: '/products' },
  { label: '支持', to: '/products' },
]

const shopNavLinks = [
  { label: '所有商品', to: '/products' },
  { label: '关于我们', to: '/products' },
  { label: '联系我们', to: '/products' },
  { label: 'FAQ', to: '/products' },
]

const navLinks = computed(() => (isHome.value ? homeNavLinks : shopNavLinks))

function isActive(link) {
  if (link.to === '/products') return route.path.startsWith('/products')
  return route.path === link.to
}

function onSearch() {
  router.push({ path: '/products', query: { q: searchQuery.value || undefined } })
}

function goHome() {
  router.push('/')
}
</script>

<template>
  <header class="header">
    <div class="header__announcement">
      <template v-if="isHome">🎉 全场包邮 | 30天无理由退货 | 正品保证</template>
      <template v-else>最快1-2个工作日可送达</template>
    </div>

    <div class="header__contact-bar">
      <div class="header__contact-inner">
        <div class="header__contact-left">
          <span class="header__contact-item">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07 19.5 19.5 0 01-6-6 19.79 19.79 0 01-3.07-8.67A2 2 0 014.11 2h3a2 2 0 012 1.72c.127.96.361 1.903.7 2.81a2 2 0 01-.45 2.11L8.09 9.91a16 16 0 006 6l1.27-1.27a2 2 0 012.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0122 16.92z"/>
            </svg>
            +86 755 1234 5678
          </span>
          <span class="header__contact-item">
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"/>
              <polyline points="22,6 12,13 2,6"/>
            </svg>
            info@cameronsino.com
          </span>
          <span v-if="isHome" class="header__tagline">专业电池及配件制造商 · 20年行业经验</span>
        </div>
        <div class="header__contact-right">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <circle cx="12" cy="12" r="10"/>
            <line x1="2" y1="12" x2="22" y2="12"/>
            <path d="M12 2a15.3 15.3 0 014 10 15.3 15.3 0 01-4 10 15.3 15.3 0 01-4-10 15.3 15.3 0 014-10z"/>
          </svg>
          中文
        </div>
      </div>
    </div>

    <div class="header__main">
      <div class="header__main-inner">
        <button class="header__logo" type="button" @click="goHome">
          <span class="header__logo-icon">CS</span>
          <span class="header__logo-text">CAMERONSINO</span>
        </button>

        <form class="header__search" @submit.prevent="onSearch">
          <input
            v-model="searchQuery"
            type="text"
            class="header__search-input"
            placeholder="搜索电池型号、设备型号..."
          />
          <button class="header__search-btn" type="submit">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
              <circle cx="11" cy="11" r="8"/>
              <line x1="21" y1="21" x2="16.65" y2="16.65"/>
            </svg>
            搜索
          </button>
        </form>

        <div class="header__actions">
          <button class="header__action-btn" type="button" aria-label="用户">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
              <path d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2"/>
              <circle cx="12" cy="7" r="4"/>
            </svg>
          </button>

          <router-link to="/wishlist" class="header__action-btn header__action-link" aria-label="心愿单">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
              <path d="M20.84 4.61a5.5 5.5 0 00-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 00-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 000-7.78z"/>
            </svg>
            <span v-if="wishlist.count" class="header__badge">{{ wishlist.count }}</span>
          </router-link>

          <router-link to="/cart" class="header__cart-link">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5">
              <circle cx="9" cy="21" r="1"/>
              <circle cx="20" cy="21" r="1"/>
              <path d="M1 1h4l2.68 13.39a2 2 0 002 1.61h9.72a2 2 0 002-1.61L23 6H6"/>
            </svg>
            <span v-if="isHome" class="header__cart-text">购物车</span>
            <span v-if="cart.count" class="header__badge">{{ cart.count }}</span>
          </router-link>
        </div>
      </div>
    </div>

    <nav class="header__nav" @mouseleave="megaMenuOpen = false">
      <div class="header__nav-inner">
        <div
          v-if="isHome"
          class="header__nav-item header__nav-item--mega"
          @mouseenter="megaMenuOpen = true"
        >
          <span class="header__nav-link header__nav-link--active">产品分类</span>
          <Transition name="mega">
            <div v-if="megaMenuOpen" class="mega-menu">
              <div class="mega-menu__types">
                <span
                  v-for="type in productTypes"
                  :key="type"
                  class="mega-menu__type"
                >{{ type }}</span>
              </div>
              <p class="mega-menu__hint">选择一个子分类查看产品</p>
              <router-link to="/products" class="mega-menu__cta" @click="megaMenuOpen = false">
                浏览全部商品 →
              </router-link>
            </div>
          </Transition>
        </div>

        <router-link
          v-for="link in navLinks"
          :key="link.label"
          :to="link.to"
          class="header__nav-link"
          :class="{ 'header__nav-link--active': isActive(link) }"
        >
          {{ link.label }}
        </router-link>
      </div>
    </nav>
  </header>
</template>

<style scoped>
.header__announcement {
  background: var(--color-top-bar);
  color: var(--color-white);
  text-align: center;
  font-size: 13px;
  padding: 8px 16px;
}

.header__contact-bar {
  background: #f0f2f5;
  border-bottom: 1px solid var(--color-border);
}

.header__contact-inner {
  max-width: var(--max-width);
  margin: 0 auto;
  padding: 8px 24px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  font-size: 13px;
  color: var(--color-text-secondary);
}

.header__contact-left {
  display: flex;
  gap: 24px;
  align-items: center;
}

.header__contact-item {
  display: flex;
  align-items: center;
  gap: 6px;
}

.header__tagline {
  color: var(--color-text-muted);
  padding-left: 8px;
  border-left: 1px solid var(--color-border);
}

.header__contact-right {
  display: flex;
  align-items: center;
  gap: 6px;
  cursor: pointer;
}

.header__main {
  background: var(--color-white);
  border-bottom: 1px solid var(--color-border);
}

.header__main-inner {
  max-width: var(--max-width);
  margin: 0 auto;
  padding: 16px 24px;
  display: flex;
  align-items: center;
  gap: 32px;
}

.header__logo {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-shrink: 0;
  background: none;
  border: none;
  cursor: pointer;
  padding: 0;
}

.header__logo-icon {
  background: var(--color-primary);
  color: var(--color-white);
  font-weight: 700;
  font-size: 14px;
  padding: 4px 6px;
  border-radius: 3px;
}

.header__logo-text {
  font-size: 20px;
  font-weight: 700;
  color: var(--color-primary);
  letter-spacing: 1px;
}

.header__search {
  flex: 1;
  display: flex;
  align-items: center;
  background: var(--color-primary-light);
  border-radius: var(--radius-lg);
  overflow: hidden;
  max-width: 640px;
}

.header__search-input {
  flex: 1;
  border: none;
  background: transparent;
  padding: 12px 20px;
  font-size: 14px;
  outline: none;
}

.header__search-btn {
  display: flex;
  align-items: center;
  gap: 6px;
  background: var(--color-primary);
  color: var(--color-white);
  border: none;
  padding: 12px 24px;
  font-size: 14px;
  cursor: pointer;
}

.header__actions {
  display: flex;
  align-items: center;
  gap: 20px;
  flex-shrink: 0;
}

.header__action-btn,
.header__action-link,
.header__cart-link {
  background: none;
  border: none;
  color: var(--color-text);
  cursor: pointer;
  padding: 4px;
  display: flex;
  align-items: center;
  gap: 6px;
  text-decoration: none;
  position: relative;
  transition: color 0.2s;
}

.header__action-btn:hover,
.header__action-link:hover,
.header__cart-link:hover {
  color: var(--color-primary);
}

.header__cart-text {
  font-size: 14px;
}

.header__badge {
  position: absolute;
  top: -4px;
  right: -8px;
  background: var(--color-danger);
  color: var(--color-white);
  font-size: 11px;
  min-width: 18px;
  height: 18px;
  border-radius: 9px;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0 4px;
  font-weight: 600;
}

.header__nav {
  background: var(--color-white);
  border-bottom: 1px solid var(--color-border);
  position: relative;
}

.header__nav-inner {
  max-width: var(--max-width);
  margin: 0 auto;
  padding: 0 24px;
  display: flex;
  gap: 32px;
  align-items: center;
}

.header__nav-item {
  position: relative;
}

.header__nav-link {
  display: inline-block;
  padding: 14px 0;
  font-size: 14px;
  color: var(--color-text);
  text-decoration: none;
  border-bottom: 2px solid transparent;
  transition: color 0.2s, border-color 0.2s;
  cursor: pointer;
}

.header__nav-link:hover,
.header__nav-link--active {
  color: var(--color-primary);
  border-bottom-color: var(--color-primary);
}

.mega-menu {
  position: absolute;
  top: 100%;
  left: 0;
  background: var(--color-white);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.1);
  padding: 20px 24px;
  min-width: 320px;
  z-index: 200;
}

.mega-menu__types {
  display: flex;
  flex-direction: column;
  gap: 4px;
  margin-bottom: 12px;
}

.mega-menu__type {
  padding: 10px 14px;
  border-radius: var(--radius-sm);
  font-size: 14px;
  cursor: pointer;
  transition: background 0.2s;
}

.mega-menu__type:hover {
  background: var(--color-primary-light);
  color: var(--color-primary);
}

.mega-menu__hint {
  font-size: 12px;
  color: var(--color-text-muted);
  margin: 0 0 12px;
}

.mega-menu__cta {
  color: var(--color-primary);
  font-size: 14px;
  text-decoration: none;
  font-weight: 500;
}

.mega-enter-active,
.mega-leave-active {
  transition: opacity 0.2s ease, transform 0.2s ease;
}

.mega-enter-from,
.mega-leave-to {
  opacity: 0;
  transform: translateY(-8px);
}
</style>
