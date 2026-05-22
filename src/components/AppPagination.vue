<script setup>
const currentPage = defineModel('currentPage', { type: Number, default: 1 })

const props = defineProps({
  totalPages: { type: Number, default: 9 },
})

function goToPage(page) {
  if (page >= 1 && page <= props.totalPages) {
    currentPage.value = page
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }
}
</script>

<template>
  <div class="pagination">
    <button
      class="pagination__arrow"
      type="button"
      :disabled="currentPage === 1"
      @click="goToPage(currentPage - 1)"
    >
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <polyline points="15 18 9 12 15 6"/>
      </svg>
    </button>

    <button
      v-for="page in totalPages"
      :key="page"
      class="pagination__page"
      :class="{ 'pagination__page--active': page === currentPage }"
      type="button"
      @click="goToPage(page)"
    >
      {{ page }}
    </button>

    <button
      class="pagination__arrow"
      type="button"
      :disabled="currentPage === totalPages"
      @click="goToPage(currentPage + 1)"
    >
      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <polyline points="9 18 15 12 9 6"/>
      </svg>
    </button>
  </div>
</template>

<style scoped>
.pagination {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 32px 0 48px;
}

.pagination__arrow {
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-sm);
  background: var(--color-white);
  color: var(--color-text-secondary);
  cursor: pointer;
}

.pagination__arrow:hover:not(:disabled) {
  border-color: var(--color-primary);
  color: var(--color-primary);
}

.pagination__arrow:disabled {
  opacity: 0.4;
  cursor: not-allowed;
}

.pagination__page {
  min-width: 32px;
  height: 32px;
  padding: 0 8px;
  border: none;
  border-radius: var(--radius-sm);
  background: transparent;
  color: var(--color-text-secondary);
  font-size: 14px;
  cursor: pointer;
}

.pagination__page--active {
  background: var(--color-primary);
  color: var(--color-white);
}
</style>
