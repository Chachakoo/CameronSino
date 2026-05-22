<script setup>
import { ref } from 'vue'
import { useUiStore } from '../stores/ui.js'

const ui = useUiStore()
const message = ref('')

function sendMessage() {
  if (!message.value.trim()) return
  ui.showToast('消息已发送，客服将尽快回复', 'success')
  message.value = ''
  ui.closeChat()
}
</script>

<template>
  <Teleport to="body">
    <Transition name="modal">
      <div v-if="ui.chatOpen" class="chat-overlay" @click.self="ui.closeChat()">
        <div class="chat-modal">
          <div class="chat-modal__header">
            <div>
              <h3>在线客服</h3>
              <p>通常 1 分钟内回复</p>
            </div>
            <button type="button" class="chat-modal__close" @click="ui.closeChat()">×</button>
          </div>
          <div class="chat-modal__body">
            <div class="chat-bubble chat-bubble--bot">
              您好！欢迎咨询 Cameronsino，请问有什么可以帮您？
            </div>
          </div>
          <div class="chat-modal__footer">
            <input
              v-model="message"
              type="text"
              placeholder="输入您的问题..."
              @keyup.enter="sendMessage"
            />
            <button type="button" class="chat-modal__send" @click="sendMessage">发送</button>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped>
.chat-overlay {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.4);
  z-index: 9000;
  display: flex;
  align-items: flex-end;
  justify-content: flex-end;
  padding: 24px;
}

.chat-modal {
  width: 380px;
  max-width: calc(100vw - 48px);
  background: var(--color-white);
  border-radius: var(--radius-md);
  overflow: hidden;
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.18);
}

.chat-modal__header {
  background: var(--color-primary);
  color: var(--color-white);
  padding: 16px 20px;
  display: flex;
  justify-content: space-between;
  align-items: flex-start;
}

.chat-modal__header h3 {
  margin: 0 0 4px;
  font-size: 16px;
}

.chat-modal__header p {
  margin: 0;
  font-size: 12px;
  opacity: 0.85;
}

.chat-modal__close {
  background: none;
  border: none;
  color: var(--color-white);
  font-size: 24px;
  cursor: pointer;
  line-height: 1;
  padding: 0;
}

.chat-modal__body {
  padding: 20px;
  min-height: 200px;
  max-height: 320px;
  overflow-y: auto;
  background: #f8f9fb;
}

.chat-bubble {
  max-width: 85%;
  padding: 12px 16px;
  border-radius: 12px 12px 12px 4px;
  font-size: 14px;
  line-height: 1.5;
}

.chat-bubble--bot {
  background: var(--color-white);
  color: var(--color-text);
  box-shadow: 0 1px 4px rgba(0, 0, 0, 0.06);
}

.chat-modal__footer {
  display: flex;
  gap: 8px;
  padding: 16px;
  border-top: 1px solid var(--color-border);
}

.chat-modal__footer input {
  flex: 1;
  padding: 10px 14px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  font-size: 14px;
  outline: none;
}

.chat-modal__footer input:focus {
  border-color: var(--color-primary);
}

.chat-modal__send {
  background: var(--color-primary);
  color: var(--color-white);
  border: none;
  padding: 10px 20px;
  border-radius: var(--radius-lg);
  cursor: pointer;
  font-size: 14px;
}

.modal-enter-active,
.modal-leave-active {
  transition: opacity 0.25s ease;
}

.modal-enter-active .chat-modal,
.modal-leave-active .chat-modal {
  transition: transform 0.25s ease;
}

.modal-enter-from,
.modal-leave-to {
  opacity: 0;
}

.modal-enter-from .chat-modal,
.modal-leave-to .chat-modal {
  transform: translateY(20px);
}
</style>
