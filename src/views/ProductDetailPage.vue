<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import AppBreadcrumb from '../components/AppBreadcrumb.vue'
import ProductCard from '../components/ProductCard.vue'
import { getProductById, getRelatedProducts } from '../data/products.js'
import { useCartStore } from '../stores/cart.js'
import { useUiStore } from '../stores/ui.js'
import batteryImg from '../assets/images/product-battery.svg'
import phoneImg from '../assets/images/product-phone.svg'

const route = useRoute()
const router = useRouter()
const cart = useCartStore()
const ui = useUiStore()

const quantity = ref(1)
const activeImage = ref(0)
const activeTab = ref('description')

const specRows = [
  { label: 'Capacity', key: 'capacity' },
  { label: 'Voltage', key: 'voltage' },
  { label: 'Type', key: 'type' },
  { label: 'Color', key: 'color' },
  { label: 'EAN Code', key: 'ean' },
  { label: 'Gross Weight', key: 'weight' },
  { label: 'Region', key: 'region' },
  { label: 'Remark', key: 'remark' },
]

const product = computed(() => getProductById(route.params.id))
const relatedProducts = computed(() =>
  product.value ? getRelatedProducts(product.value.id) : []
)
const images = computed(() => {
  if (!product.value) return []
  return product.value.images || [
    product.value.imageType === 'phone' ? phoneImg : batteryImg,
  ]
})

watch(() => route.params.id, () => {
  quantity.value = 1
  activeImage.value = 0
  activeTab.value = 'description'
})

watch(product, (p) => {
  if (!p) router.replace('/products')
}, { immediate: true })

function addToCart() {
  if (!product.value || product.value.status !== 'inStock') return
  cart.addItem(product.value, quantity.value)
  ui.showToast(`已加入购物车 × ${quantity.value}`)
}

function quickShop() {
  addToCart()
  router.push('/cart')
}

function changeQty(delta) {
  quantity.value = Math.max(1, quantity.value + delta)
}
</script>

<template>
  <div v-if="product" class="detail">
    <AppBreadcrumb :items="[
      { label: '首页', to: '/' },
      { label: '所有商品', to: '/products' },
      { label: product.category, to: '/products' },
      { label: product.subCategory, to: '/products' },
      { label: product.sku, to: null },
    ]" />

    <div class="detail__body">
      <!-- 三栏：主图 | 商品信息 | 竖向缩略图 -->
      <div class="detail__top">
        <div class="detail__gallery">
          <div class="detail__main-image">
            <img :src="images[activeImage]" :alt="product.title" />
          </div>
          <div class="detail__horiz-thumbs">
            <button
              v-for="(img, idx) in images"
              :key="'h' + idx"
              class="detail__horiz-thumb"
              :class="{ 'detail__horiz-thumb--active': activeImage === idx }"
              type="button"
              @click="activeImage = idx"
            >
              <img :src="img" :alt="`${product.sku} thumb ${idx + 1}`" />
            </button>
          </div>
        </div>

        <div class="detail__info">
          <p class="detail__sku">{{ product.sku }}</p>
          <h1 class="detail__title">{{ product.title }}</h1>

          <div class="detail__price-row">
            <span class="detail__price">${{ product.price.toFixed(2) }}</span>
            <span class="detail__warranty">&nbsp;&nbsp; 12个月质保&nbsp; &nbsp;</span>
            <div class="detail__qty">
              <button type="button" aria-label="减少" @click="changeQty(-1)">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <line x1="5" y1="12" x2="19" y2="12"/>
                </svg>
              </button>
              <span>{{ quantity }}</span>
              <button type="button" aria-label="增加" @click="changeQty(1)">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <line x1="12" y1="5" x2="12" y2="19"/>
                  <line x1="5" y1="12" x2="19" y2="12"/>
                </svg>
              </button>
            </div>
          </div>

          <button
            v-if="product.status === 'inStock'"
            class="detail__btn detail__btn--cart"
            type="button"
            @click="addToCart"
          >ADD TO CART</button>
          <button
            v-if="product.status === 'inStock'"
            class="detail__btn detail__btn--quick"
            type="button"
            @click="quickShop"
          >QUICK SHOP</button>
          <button
            v-else-if="product.status === 'outOfStock'"
            class="detail__btn detail__btn--notify"
            type="button"
            @click="ui.openNotify(product)"
          >到货通知我</button>

          <div class="detail__specs">
            <div v-for="row in specRows" :key="row.key" class="detail__spec-row">
              <span class="detail__spec-label">{{ row.label }}</span>
              <span class="detail__spec-value">{{ product.specs[row.key] }}</span>
            </div>
          </div>
        </div>

        <div class="detail__vert-thumbs">
          <button
            v-for="(img, idx) in images"
            :key="'v' + idx"
            class="detail__vert-thumb"
            :class="{ 'detail__vert-thumb--active': activeImage === idx }"
            type="button"
            @click="activeImage = idx"
          >
            <img :src="img" :alt="`${product.sku} ${idx + 1}`" />
          </button>
        </div>
      </div>

      <!-- 产品描述 / Part Number -->
      <section class="detail__tabs">
        <div class="detail__tab-nav">
          <button
            type="button"
            class="detail__tab-btn"
            :class="{ 'detail__tab-btn--active': activeTab === 'description' }"
            @click="activeTab = 'description'"
          >产品描述</button>
          <button
            type="button"
            class="detail__tab-btn"
            :class="{ 'detail__tab-btn--active': activeTab === 'parts' }"
            @click="activeTab = 'parts'"
          >Part Number</button>
        </div>
        <div v-if="activeTab === 'description'" class="detail__tab-panel">
          <p>{{ product.description }}</p>
        </div>
        <div v-else class="detail__tab-panel">
          <table class="detail__table">
            <thead>
              <tr>
                <th>Comparable Follower Model</th>
                <th>Part Number</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(pn, i) in product.partNumbers" :key="i">
                <td>{{ pn.model }}</td>
                <td>{{ pn.partNo }}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <!-- 关联推荐 -->
      <section class="detail__related">
        <h2 class="detail__related-title">关联推荐</h2>
        <div class="detail__related-grid">
          <ProductCard v-for="p in relatedProducts" :key="p.id" :product="p" />
        </div>
      </section>
    </div>
  </div>
</template>

<style scoped>
.detail {
  flex: 1;
  background: var(--color-bg);
}

.detail__body {
  max-width: var(--max-width);
  margin: 0 auto;
  padding: 24px;
}

/* 三栏布局：710 + 644 + 130 ≈ 1484 */
.detail__top {
  display: grid;
  grid-template-columns: 710px 1fr 130px;
  gap: 0 46px;
  align-items: start;
}

.detail__gallery {
  width: 710px;
}

.detail__main-image {
  width: 710px;
  height: 710px;
  background: var(--color-white);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
}

.detail__main-image img {
  width: 100%;
  height: 100%;
  object-fit: contain;
  padding: 20px;
}

.detail__horiz-thumbs {
  display: flex;
  gap: 8px;
  margin-top: 16px;
  width: 710px;
}

.detail__horiz-thumb {
  width: 169px;
  height: 169px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-white);
  padding: 6px;
  cursor: pointer;
  overflow: hidden;
  flex-shrink: 0;
  transition: border-color 0.2s;
}

.detail__horiz-thumb--active {
  border-color: var(--color-primary);
  border-width: 2px;
}

.detail__horiz-thumb img {
  width: 100%;
  height: 100%;
  object-fit: contain;
}

.detail__info {
  min-width: 0;
  padding-top: 0;
}

.detail__sku {
  font-size: 14px;
  color: var(--color-text);
  font-weight: 500;
  margin: 0 0 8px;
  line-height: 1.4;
}

.detail__title {
  font-size: 16px;
  font-weight: 400;
  line-height: 1.5;
  color: var(--color-text);
  margin: 0 0 20px;
  max-width: 568px;
}

.detail__price-row {
  display: flex;
  align-items: center;
  margin-bottom: 20px;
  gap: 0;
}

.detail__price {
  font-size: 30px;
  font-weight: 400;
  color: var(--color-text);
  line-height: 40px;
}

.detail__warranty {
  font-size: 13px;
  color: var(--color-text-secondary);
  margin-left: 8px;
}

.detail__qty {
  margin-left: auto;
  display: flex;
  align-items: center;
  width: 146px;
  height: 42px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-pill);
  background: var(--color-white);
  overflow: hidden;
}

.detail__qty button {
  width: 40px;
  height: 40px;
  border: none;
  background: transparent;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--color-text-secondary);
}

.detail__qty span {
  flex: 1;
  text-align: center;
  font-size: 15px;
  color: var(--color-text);
}

.detail__btn {
  display: block;
  width: 555px;
  max-width: 100%;
  border-radius: var(--radius-pill);
  font-size: 14px;
  font-weight: 600;
  letter-spacing: 0.5px;
  cursor: pointer;
  transition: opacity 0.2s;
  text-align: center;
}

.detail__btn--cart {
  height: 56px;
  background: var(--color-primary);
  color: var(--color-white);
  border: none;
  box-shadow: 0 1px 3px rgba(0, 0, 0, 0.1);
  margin-bottom: 12px;
}

.detail__btn--cart:hover {
  background: var(--color-primary-dark);
}

.detail__btn--quick {
  height: 60px;
  background: var(--color-white);
  color: var(--color-primary);
  border: 2px solid var(--color-primary);
  margin-bottom: 24px;
}

.detail__btn--quick:hover {
  background: var(--color-primary-light);
}

.detail__btn--notify {
  height: 56px;
  background: var(--color-danger);
  color: var(--color-white);
  border: none;
  margin-bottom: 24px;
}

.detail__specs {
  width: 556px;
  max-width: 100%;
  background: var(--color-white);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  padding: 4px 0;
}

.detail__spec-row {
  display: flex;
  justify-content: space-between;
  padding: 10px 20px;
  font-size: 14px;
  border-bottom: 1px solid #eef2f6;
}

.detail__spec-row:last-child {
  border-bottom: none;
}

.detail__spec-label {
  color: var(--color-text-secondary);
}

.detail__spec-value {
  color: var(--color-text);
  text-align: right;
}

.detail__vert-thumbs {
  display: flex;
  flex-direction: column;
  gap: 4px;
  width: 130px;
}

.detail__vert-thumb {
  width: 130px;
  height: 199px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-white);
  padding: 6px;
  cursor: pointer;
  overflow: hidden;
  transition: border-color 0.2s;
}

.detail__vert-thumb--active {
  border-color: var(--color-primary);
  border-width: 2px;
}

.detail__vert-thumb img {
  width: 100%;
  height: 100%;
  object-fit: contain;
}

.detail__tabs {
  margin-top: 48px;
  background: var(--color-white);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  padding: 0 24px 24px;
}

.detail__tab-nav {
  display: flex;
  gap: 32px;
  border-bottom: 1px solid var(--color-border);
}

.detail__tab-nav button {
  background: none;
  border: none;
  padding: 16px 0;
  font-size: 15px;
  color: var(--color-text-secondary);
  cursor: pointer;
  border-bottom: 2px solid transparent;
  margin-bottom: -1px;
}

.detail__tab-btn--active {
  color: var(--color-primary) !important;
  border-bottom-color: var(--color-primary) !important;
}

.detail__tab-panel {
  padding-top: 20px;
  font-size: 14px;
  line-height: 1.8;
  color: var(--color-text-secondary);
}

.detail__table {
  width: 100%;
  border-collapse: collapse;
}

.detail__table th,
.detail__table td {
  padding: 12px 16px;
  border: 1px solid var(--color-border);
  text-align: left;
  font-size: 14px;
}

.detail__table th {
  background: #f8f9fb;
  font-weight: 500;
  color: var(--color-text);
}

.detail__related {
  margin-top: 48px;
  padding-bottom: 48px;
}

.detail__related-title {
  font-size: 18px;
  font-weight: 500;
  margin: 0 0 20px;
  color: var(--color-text);
}

.detail__related-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 16px;
}

@media (max-width: 1200px) {
  .detail__top {
    grid-template-columns: 1fr;
  }
  .detail__gallery,
  .detail__main-image,
  .detail__horiz-thumbs {
    width: 100%;
  }
  .detail__main-image {
    height: auto;
    aspect-ratio: 1;
  }
  .detail__vert-thumbs {
    flex-direction: row;
    width: 100%;
    overflow-x: auto;
  }
  .detail__vert-thumb {
    width: 100px;
    height: 120px;
    flex-shrink: 0;
  }
  .detail__btn {
    width: 100%;
  }
}
</style>
