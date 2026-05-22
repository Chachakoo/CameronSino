import { createRouter, createWebHistory } from 'vue-router'

const routes = [
  {
    path: '/',
    component: () => import('../layouts/MainLayout.vue'),
    children: [
      {
        path: '',
        name: 'home',
        component: () => import('../views/HomePage.vue'),
        meta: { headerVariant: 'home', title: '首页' },
      },
      {
        path: 'products',
        name: 'products',
        component: () => import('../views/ProductListPage.vue'),
        meta: { headerVariant: 'shop', title: '所有商品' },
      },
      {
        path: 'products/:id',
        name: 'product-detail',
        component: () => import('../views/ProductDetailPage.vue'),
        meta: { headerVariant: 'shop', title: '商品详情' },
      },
      {
        path: 'cart',
        name: 'cart',
        component: () => import('../views/CartPage.vue'),
        meta: { headerVariant: 'shop', title: '购物车' },
      },
      {
        path: 'wishlist',
        name: 'wishlist',
        component: () => import('../views/WishlistPage.vue'),
        meta: { headerVariant: 'shop', title: '心愿单' },
      },
      {
        path: 'checkout',
        name: 'checkout',
        component: () => import('../views/CheckoutNewPage.vue'),
        meta: { headerVariant: 'shop', title: '结算' },
      },
      {
        path: 'checkout/existing',
        name: 'checkout-existing',
        component: () => import('../views/CheckoutExistingPage.vue'),
        meta: { headerVariant: 'shop', title: '结算' },
      },
    ],
  },
]

const router = createRouter({
  history: createWebHistory(),
  routes,
  scrollBehavior(to, from, savedPosition) {
    if (savedPosition) return savedPosition
    if (to.hash) return { el: to.hash, behavior: 'smooth' }
    return { top: 0, behavior: 'smooth' }
  },
})

export default router
