<script setup>
import { ref } from 'vue'
import { useRouter } from 'vue-router'
import CheckoutBreadcrumb from '../components/checkout/CheckoutBreadcrumb.vue'
import OrderSummary from '../components/checkout/OrderSummary.vue'
import { useCheckoutStore } from '../stores/checkout.js'
import { useUiStore } from '../stores/ui.js'

const router = useRouter()
const checkout = useCheckoutStore()
const ui = useUiStore()

const cardForm = ref({
  number: '',
  name: 'John Doe',
  expiry: '',
  cvv: '123',
})

function submitOrder() {
  checkout.saveAddressFromForm()
  ui.showToast('订单提交成功')
  router.push('/')
}

function goExisting() {
  checkout.saveAddressFromForm()
  router.push('/checkout/existing')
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
            <p class="checkout__secure">
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <rect x="3" y="11" width="18" height="11" rx="2"/>
                <path d="M7 11V7a5 5 0 0110 0v4"/>
              </svg>
              安全加密结算
            </p>
          </div>

          <!-- 联系信息 -->
          <section class="checkout-card">
            <h2>联系信息</h2>
            <label class="checkout-checkbox">
              <input v-model="checkout.emailOptIn" type="checkbox" />
              <span>通过电子邮件向我发送新闻和优惠信息</span>
            </label>
          </section>

          <!-- 收货地址 -->
          <section class="checkout-card">
            <div class="checkout-card__head">
              <h2>收货地址</h2>
              <button type="button" class="checkout-link" @click="goExisting">使用已保存地址</button>
            </div>
            <div class="checkout-fields">
              <div class="checkout-field">
                <label>公司 (可选)</label>
                <input v-model="checkout.addressForm.company" type="text" />
              </div>
              <div class="checkout-field">
                <label>街道地址</label>
                <input v-model="checkout.addressForm.address" type="text" placeholder="街道地址" />
              </div>
              <div class="checkout-field">
                <label>公寓、楼层等 (可选)</label>
                <input v-model="checkout.addressForm.apartment" type="text" placeholder="公寓、楼层等" />
              </div>
              <div class="checkout-field-row">
                <div class="checkout-field">
                  <label>省/州</label>
                  <input v-model="checkout.addressForm.state" type="text" />
                </div>
                <div class="checkout-field">
                  <label>城市</label>
                  <input v-model="checkout.addressForm.city" type="text" />
                </div>
              </div>
            </div>
          </section>

          <!-- 配送方式 -->
          <section class="checkout-card checkout-card--muted">
            <h2>配送方式</h2>
            <p class="checkout-hint">Enter your shipping address to view available shipping methods.</p>
            <p class="checkout-hint-cn">请输入收货地址</p>
          </section>

          <!-- 支付方式 -->
          <section class="checkout-card">
            <h2>支付方式</h2>
            <p class="checkout-sub-label">借记卡</p>
            <div class="checkout-fields">
              <div class="checkout-field">
                <input v-model="cardForm.number" type="text" placeholder="1234 5678 9012 3456" />
              </div>
              <div class="checkout-field">
                <input v-model="cardForm.name" type="text" placeholder="John Doe" />
              </div>
              <div class="checkout-field-row">
                <div class="checkout-field">
                  <input v-model="cardForm.expiry" type="text" placeholder="MM/YY" />
                </div>
                <div class="checkout-field checkout-field--cvv">
                  <input v-model="cardForm.cvv" type="text" placeholder="123" />
                </div>
              </div>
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

        <OrderSummary />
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
  margin-bottom: 24px;
}

.checkout__head h1 {
  font-size: 30px;
  font-weight: 400;
  color: var(--color-text);
  margin: 0 0 8px;
  line-height: 36px;
}

.checkout__secure {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 14px;
  color: var(--color-text-secondary);
  margin: 0;
}

.checkout-card {
  background: var(--color-white);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-card);
  padding: 24px;
  margin-bottom: 16px;
}

.checkout-card--muted {
  background: #fafbfc;
}

.checkout-card h2 {
  font-size: 18px;
  font-weight: 500;
  margin: 0 0 16px;
  color: var(--color-text);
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
  background: none;
  border: none;
  color: var(--color-primary);
  font-size: 14px;
  cursor: pointer;
  text-decoration: underline;
}

.checkout-checkbox {
  display: flex;
  align-items: center;
  gap: 10px;
  font-size: 14px;
  color: var(--color-text-secondary);
  cursor: pointer;
}

.checkout-fields {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.checkout-field-row {
  display: flex;
  gap: 12px;
}

.checkout-field-row .checkout-field {
  flex: 1;
}

.checkout-field label {
  display: block;
  font-size: 13px;
  color: var(--color-text-secondary);
  margin-bottom: 6px;
}

.checkout-field input,
.checkout-card textarea {
  width: 100%;
  padding: 12px 14px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  font-size: 14px;
  box-sizing: border-box;
  outline: none;
  font-family: inherit;
}

.checkout-field input:focus,
.checkout-card textarea:focus {
  border-color: var(--color-primary);
}

.checkout-field--cvv {
  max-width: 120px;
}

.checkout-hint {
  font-size: 14px;
  color: var(--color-text-muted);
  margin: 0 0 4px;
}

.checkout-hint-cn {
  font-size: 13px;
  color: var(--color-text-muted);
  margin: 0;
}

.checkout-sub-label {
  font-size: 14px;
  color: var(--color-text-secondary);
  margin: 0 0 12px;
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
  transition: background 0.2s;
}

.checkout-submit:hover {
  background: var(--color-primary-dark);
}

@media (max-width: 1100px) {
  .checkout__layout {
    flex-direction: column;
  }
}
</style>
