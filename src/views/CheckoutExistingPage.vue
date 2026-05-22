<script setup>
import { onMounted } from 'vue'
import { useRouter } from 'vue-router'
import CheckoutBreadcrumb from '../components/checkout/CheckoutBreadcrumb.vue'
import OrderSummary from '../components/checkout/OrderSummary.vue'
import { useCheckoutStore } from '../stores/checkout.js'
import { useUiStore } from '../stores/ui.js'

const router = useRouter()
const checkout = useCheckoutStore()
const ui = useUiStore()

onMounted(() => {
  checkout.hasSavedAddress = true
})

function submitOrder() {
  ui.showToast('订单提交成功')
  router.push('/')
}
</script>

<template>
  <div class="checkout">
    <CheckoutBreadcrumb />

    <main class="checkout__main">
      <div class="checkout__layout">
        <div class="checkout__form-col">
          <div class="checkout__head">
            <h1>结算</h1>
            <div class="checkout__head-right">
              <p class="checkout__secure">
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <rect x="3" y="11" width="18" height="11" rx="2"/>
                  <path d="M7 11V7a5 5 0 0110 0v4"/>
                </svg>
                安全加密结算
              </p>
              <button type="button" class="checkout-logout" @click="router.push('/')">退出登录</button>
            </div>
          </div>

          <!-- 收货地址 -->
          <section class="checkout-card">
            <div class="checkout-card__head">
              <h2>收货地址</h2>
              <router-link to="/checkout" class="checkout-link">添加地址</router-link>
            </div>
            <div class="address-list">
              <label
                v-for="addr in checkout.savedAddresses"
                :key="addr.id"
                class="address-card"
                :class="{ 'address-card--active': checkout.selectedAddressId === addr.id }"
              >
                <input
                  v-model="checkout.selectedAddressId"
                  type="radio"
                  :value="addr.id"
                  class="address-card__radio"
                />
                <div class="address-card__body">
                  <span v-if="addr.isDefault" class="address-card__tag">默认</span>
                  <p class="address-card__line">
                    {{ addr.name }}，{{ addr.line }}，
                  </p>
                  <p class="address-card__line">{{ addr.city }} {{ addr.country }}</p>
                </div>
              </label>
            </div>
          </section>

          <!-- 配送方式 -->
          <section class="checkout-card">
            <h2>配送方式</h2>
            <div class="radio-list">
              <label
                v-for="method in checkout.shippingMethods"
                :key="method.id"
                class="radio-item"
                :class="{ 'radio-item--active': checkout.selectedShippingId === method.id }"
              >
                <input v-model="checkout.selectedShippingId" type="radio" :value="method.id" />
                <span class="radio-item__label">{{ method.label }}</span>
                <span class="radio-item__price">{{ method.note }}</span>
              </label>
            </div>
          </section>

          <!-- 支付方式 -->
          <section class="checkout-card">
            <div class="checkout-card__head">
              <h2>支付方式</h2>
              <button type="button" class="checkout-link">添加银行卡</button>
            </div>
            <p class="checkout-sub-label">借记卡</p>
            <div class="radio-list">
              <label
                v-for="card in checkout.savedPaymentMethods"
                :key="card.id"
                class="radio-item radio-item--card"
                :class="{ 'radio-item--active': checkout.selectedPaymentId === card.id }"
              >
                <input v-model="checkout.selectedPaymentId" type="radio" :value="card.id" />
                <span class="radio-item__label">{{ card.label }}</span>
                <span class="radio-item__price">{{ card.detail }}</span>
              </label>
            </div>
            <button type="button" class="checkout-quick-pay">快速结账</button>
          </section>

          <!-- 备注 -->
          <section class="checkout-card">
            <h2>备注</h2>
            <textarea v-model="checkout.remark" rows="3" placeholder="订单备注（可选）"></textarea>
          </section>

          <button class="checkout-submit" type="button" @click="submitOrder">确认下单</button>
        </div>

        <OrderSummary show-shipping show-tax />
      </div>
    </main>
  </div>
</template>

<style scoped>
.checkout {
  flex: 1;
  background: var(--color-bg);
}

.checkout__main {
  max-width: var(--max-width);
  margin: 0 auto;
  padding: 24px;
}

.checkout__layout {
  display: flex;
  gap: 32px;
  align-items: flex-start;
}

.checkout__form-col {
  flex: 1;
  max-width: 979px;
}

.checkout__head {
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
  margin-bottom: 24px;
}

.checkout__head h1 {
  font-size: 30px;
  font-weight: 400;
  color: var(--color-text);
  margin: 0;
  line-height: 36px;
}

.checkout__head-right {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 8px;
}

.checkout__secure {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
  color: var(--color-text-secondary);
  margin: 0;
}

.checkout-logout {
  background: none;
  border: none;
  color: var(--color-text-muted);
  font-size: 13px;
  cursor: pointer;
  text-decoration: underline;
}

.checkout-card {
  background: var(--color-white);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-card);
  padding: 24px;
  margin-bottom: 16px;
}

.checkout-card h2 {
  font-size: 18px;
  font-weight: 500;
  margin: 0 0 16px;
}

.checkout-card__head {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

.checkout-card__head h2 {
  margin: 0;
}

.checkout-link {
  color: var(--color-primary);
  font-size: 14px;
  text-decoration: underline;
  background: none;
  border: none;
  cursor: pointer;
}

.address-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.address-card {
  display: flex;
  gap: 12px;
  padding: 16px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  cursor: pointer;
  transition: border-color 0.2s;
}

.address-card--active {
  border-color: var(--color-primary);
  background: var(--color-primary-light);
}

.address-card__radio {
  margin-top: 4px;
  accent-color: var(--color-primary);
}

.address-card__tag {
  display: inline-block;
  background: var(--color-primary);
  color: var(--color-white);
  font-size: 11px;
  padding: 2px 8px;
  border-radius: var(--radius-sm);
  margin-bottom: 6px;
}

.address-card__line {
  font-size: 14px;
  color: var(--color-text);
  margin: 0;
  line-height: 1.6;
}

.radio-list {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.radio-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px 16px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  cursor: pointer;
  font-size: 14px;
}

.radio-item--active {
  border-color: var(--color-primary);
  background: var(--color-primary-light);
}

.radio-item input {
  accent-color: var(--color-primary);
}

.radio-item__label {
  flex: 1;
  color: var(--color-text);
}

.radio-item__price {
  color: var(--color-text-secondary);
}

.checkout-sub-label {
  font-size: 14px;
  color: var(--color-text-secondary);
  margin: 0 0 12px;
}

.checkout-card textarea {
  width: 100%;
  padding: 12px 14px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  font-size: 14px;
  box-sizing: border-box;
  font-family: inherit;
  resize: vertical;
}

.checkout-quick-pay {
  margin-top: 16px;
  background: none;
  border: none;
  color: var(--color-primary);
  font-size: 14px;
  cursor: pointer;
  text-decoration: underline;
  padding: 0;
}

.checkout-submit {
  width: 100%;
  background: var(--color-primary);
  color: var(--color-white);
  border: none;
  padding: 16px;
  border-radius: var(--radius-lg);
  font-size: 16px;
  font-weight: 600;
  cursor: pointer;
  margin-top: 8px;
}

@media (max-width: 1100px) {
  .checkout__layout { flex-direction: column; }
}
</style>
