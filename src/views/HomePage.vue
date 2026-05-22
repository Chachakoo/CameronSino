<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import ProductCard from '../components/ProductCard.vue'
import { heroSlides, homeCategoryCards } from '../data/homeCategories.js'
import { products } from '../data/products.js'

const router = useRouter()
const activeSlide = ref(0)
const featuredProducts = products.slice(0, 10)

function goProducts(category) {
  router.push({ path: '/products', query: category ? { category } : {} })
}
</script>

<template>
  <div class="home">
    <!-- Hero Banner -->
    <section class="hero">
      <div class="hero__inner">
        <div class="hero__content">
          <Transition name="slide" mode="out-in">
            <div :key="activeSlide">
              <h1 class="hero__title">{{ heroSlides[activeSlide].title }}</h1>
              <p class="hero__desc">{{ heroSlides[activeSlide].desc }}</p>
              <button class="hero__cta" type="button" @click="goProducts('Communications')">
                {{ heroSlides[activeSlide].cta }}
              </button>
            </div>
          </Transition>
        </div>
        <div class="hero__visual">
          <div class="hero__phone"></div>
          <div class="hero__battery"></div>
        </div>
      </div>
    </section>

    <!-- Category Cards -->
    <section class="section">
      <div class="section__inner">
        <h2 class="section__title">产品分类</h2>
        <div class="category-grid">
          <button
            v-for="cat in homeCategoryCards"
            :key="cat.id"
            class="category-card"
            type="button"
            @click="goProducts()"
          >
            <span class="category-card__icon">{{ cat.icon }}</span>
            <div class="category-card__info">
              <span class="category-card__type">{{ cat.type }}</span>
              <span class="category-card__name">{{ cat.name }}</span>
              <span class="category-card__count">{{ cat.count }} 件商品</span>
            </div>
            <svg class="category-card__arrow" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <polyline points="9 18 15 12 9 6"/>
            </svg>
          </button>
        </div>
      </div>
    </section>

    <!-- Featured Products -->
    <section class="section section--products">
      <div class="section__inner">
        <div class="section__header">
          <h2 class="section__title">热门商品</h2>
          <router-link to="/products" class="section__more">查看全部 →</router-link>
        </div>
        <div class="product-grid">
          <ProductCard
            v-for="product in featuredProducts"
            :key="product.id"
            :product="product"
          />
        </div>
      </div>
    </section>
  </div>
</template>

<style scoped>
.home {
  background: var(--color-bg);
  flex: 1;
}

.hero {
  background: linear-gradient(135deg, #e8f2fc 0%, #f5f7fa 50%, #ffffff 100%);
  padding: 48px 0 64px;
}

.hero__inner {
  max-width: var(--max-width);
  margin: 0 auto;
  padding: 0 24px;
  display: flex;
  align-items: center;
  gap: 48px;
}

.hero__content {
  flex: 1;
  min-width: 0;
}

.hero__title {
  font-size: 36px;
  font-weight: 700;
  color: var(--color-text);
  margin: 0 0 16px;
  line-height: 1.3;
}

.hero__desc {
  font-size: 16px;
  color: var(--color-text-secondary);
  line-height: 1.7;
  margin: 0 0 28px;
  max-width: 520px;
}

.hero__cta {
  background: var(--color-primary);
  color: var(--color-white);
  border: none;
  padding: 14px 32px;
  border-radius: var(--radius-lg);
  font-size: 15px;
  cursor: pointer;
  transition: background 0.2s, transform 0.2s;
}

.hero__cta:hover {
  background: var(--color-primary-dark);
  transform: translateY(-1px);
}

.hero__visual {
  width: 360px;
  height: 280px;
  position: relative;
  flex-shrink: 0;
}

.hero__phone {
  position: absolute;
  right: 40px;
  top: 20px;
  width: 100px;
  height: 180px;
  background: #1a1a2e;
  border-radius: 16px;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.15);
}

.hero__battery {
  position: absolute;
  left: 20px;
  bottom: 30px;
  width: 140px;
  height: 80px;
  background: linear-gradient(145deg, #fff, #e8ecf0);
  border-radius: 8px;
  border: 2px solid #c8d0d8;
  box-shadow: 0 4px 16px rgba(0, 102, 204, 0.1);
}

.section {
  padding: 48px 0;
}

.section--products {
  padding-bottom: 64px;
}

.section__inner {
  max-width: var(--max-width);
  margin: 0 auto;
  padding: 0 24px;
}

.section__header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 24px;
}

.section__title {
  font-size: 22px;
  font-weight: 600;
  margin: 0 0 24px;
  color: var(--color-text);
}

.section__header .section__title {
  margin-bottom: 0;
}

.section__more {
  color: var(--color-primary);
  text-decoration: none;
  font-size: 14px;
}

.category-grid {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 16px;
}

.category-card {
  display: flex;
  align-items: center;
  gap: 16px;
  padding: 20px;
  background: var(--color-white);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  cursor: pointer;
  text-align: left;
  transition: border-color 0.2s, box-shadow 0.2s, transform 0.2s;
}

.category-card:hover {
  border-color: var(--color-primary);
  box-shadow: 0 4px 12px rgba(0, 102, 204, 0.08);
  transform: translateY(-2px);
}

.category-card__icon {
  font-size: 28px;
  width: 48px;
  text-align: center;
}

.category-card__info {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.category-card__type {
  font-size: 12px;
  color: var(--color-text-muted);
}

.category-card__name {
  font-size: 16px;
  font-weight: 500;
  color: var(--color-text);
}

.category-card__count {
  font-size: 12px;
  color: var(--color-primary);
}

.category-card__arrow {
  color: var(--color-text-muted);
  flex-shrink: 0;
}

.product-grid {
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  gap: 16px;
}

.slide-enter-active,
.slide-leave-active {
  transition: opacity 0.3s ease, transform 0.3s ease;
}

.slide-enter-from {
  opacity: 0;
  transform: translateX(20px);
}

.slide-leave-to {
  opacity: 0;
  transform: translateX(-20px);
}

@media (max-width: 1200px) {
  .product-grid { grid-template-columns: repeat(4, 1fr); }
  .category-grid { grid-template-columns: repeat(2, 1fr); }
}

@media (max-width: 768px) {
  .hero__inner { flex-direction: column; }
  .hero__visual { display: none; }
  .product-grid { grid-template-columns: repeat(2, 1fr); }
  .category-grid { grid-template-columns: 1fr; }
}
</style>
