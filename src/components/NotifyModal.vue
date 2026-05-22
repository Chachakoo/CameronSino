<script setup>
import { ref } from 'vue'
import { useUiStore } from '../stores/ui.js'
import { useWishlistStore } from '../stores/wishlist.js'

const ui = useUiStore()
const wishlist = useWishlistStore()
const email = ref('')

function submit() {
  if (!email.value.trim()) {
    ui.showToast('请输入邮箱地址', 'info')
    return
  }
  if (ui.notifyModal) {
    wishlist.add(ui.notifyModal.id)
  }
  ui.showToast('已订阅到货通知，商品到货后将邮件通知您', 'success')
  ui.closeNotify()
  email.value = ''
}
</script>

<template>
  <Teleport to="body">
    <Transition name="modal">
      <div v-if="ui.notifyModal" class="notify-overlay" @click.self="ui.closeNotify()">
        <div class="notify-modal">
          <button type="button" class="notify-modal__close" @click="ui.closeNotify()">×</button>
          <h3>到货通知我</h3>
          <p class="notify-modal__product">{{ ui.notifyModal.sku }}</p>
          <p class="notify-modal__desc">该商品暂时缺货，留下邮箱，到货后第一时间通知您。</p>
          <input
            v-model="email"
            type="email"
            placeholder="请输入你的邮箱"
            @keyup.enter="submit"
          />
          <div class="notify-modal__actions">
            <button type="button" class="btn-secondary" @click="ui.closeNotify()">取消</button>
            <button type="button" class="btn-primary" @click="submit">提交</button>
          </div>
          <p class="notify-modal__hint">缺货是否需要加入心愿清单？提交后将自动加入心愿单。</p>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.notify-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.45);
  z-index: 9000;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
}

.notify-modal {
  background: var(--color-white);
  border-radius: var(--radius-md);
  padding: 32px;
  width: 420px;
  max-width: 100%;
  position: relative;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.15);
}

.notify-modal__close {
  position: absolute;
  top: 16px;
  right: 16px;
  background: none;
  border: none;
  font-size: 24px;
  color: var(--color-text-muted);
  cursor: pointer;
}

.notify-modal h3 {
  margin: 0 0 8px;
  font-size: 18px;
}

.notify-modal__product {
  color: var(--color-primary);
  font-weight: 600;
  margin: 0 0 8px;
}

.notify-modal__desc {
  color: var(--color-text-secondary);
  font-size: 14px;
  margin: 0 0 20px;
  line-height: 1.6;
}

.notify-modal input {
  width: 100%;
  padding: 12px 16px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  font-size: 14px;
  margin-bottom: 16px;
  box-sizing: border-box;
  outline: none;
}

.notify-modal input:focus {
  border-color: var(--color-primary);
}

.notify-modal__actions {
  display: flex;
  gap: 12px;
  justify-content: flex-end;
}

.btn-primary {
  background: var(--color-primary);
  color: var(--color-white);
  border: none;
  padding: 10px 24px;
  border-radius: var(--radius-lg);
  cursor: pointer;
  font-size: 14px;
}

.btn-secondary {
  background: var(--color-white);
  color: var(--color-text);
  border: 1px solid var(--color-border);
  padding: 10px 24px;
  border-radius: var(--radius-lg);
  cursor: pointer;
  font-size: 14px;
}

.notify-modal__hint {
  margin: 16px 0 0;
  font-size: 12px;
  color: var(--color-text-muted);
}

.modal-enter-active,
.modal-leave-active {
  transition: opacity 0.25s ease;
}

.modal-enter-from,
.modal-leave-to {
  opacity: 0;
}
</style>
