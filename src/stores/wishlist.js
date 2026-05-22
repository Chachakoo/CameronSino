import { defineStore } from 'pinia'
import { computed, ref } from 'vue'

export const useWishlistStore = defineStore('wishlist', () => {
  const ids = ref(new Set())

  const count = computed(() => ids.value.size)

  function isWishlisted(productId) {
    return ids.value.has(productId)
  }

  function toggle(productId) {
    const next = new Set(ids.value)
    if (next.has(productId)) {
      next.delete(productId)
    } else {
      next.add(productId)
    }
    ids.value = next
    return ids.value.has(productId)
  }

  function add(productId) {
    const next = new Set(ids.value)
    next.add(productId)
    ids.value = next
  }

  function remove(productId) {
    const next = new Set(ids.value)
    next.delete(productId)
    ids.value = next
  }

  return { ids, count, isWishlisted, toggle, add, remove }
})
