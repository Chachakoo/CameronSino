import { defineStore } from 'pinia'
import { ref } from 'vue'

export const useUiStore = defineStore('ui', () => {
  const toasts = ref([])
  const chatOpen = ref(false)
  const notifyModal = ref(null)
  let toastId = 0

  function showToast(message, type = 'success') {
    const id = ++toastId
    toasts.value.push({ id, message, type })
    setTimeout(() => {
      toasts.value = toasts.value.filter((t) => t.id !== id)
    }, 2800)
  }

  function openChat() {
    chatOpen.value = true
  }

  function closeChat() {
    chatOpen.value = false
  }

  function openNotify(product) {
    notifyModal.value = product
  }

  function closeNotify() {
    notifyModal.value = null
  }

  return {
    toasts,
    chatOpen,
    notifyModal,
    showToast,
    openChat,
    closeChat,
    openNotify,
    closeNotify,
  }
})
