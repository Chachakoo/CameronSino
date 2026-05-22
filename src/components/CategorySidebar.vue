<script setup>
import { ref } from 'vue'
import { categories as initialCategories } from '../data/categories.js'

const categorySearch = ref('')
const categories = ref(
  initialCategories.map((cat) => ({ ...cat, children: cat.children ? [...cat.children] : undefined }))
)

function toggleCategory(id) {
  categories.value = categories.value.map((cat) => {
    if (cat.id === id) {
      return { ...cat, expanded: !cat.expanded }
    }
    return cat
  })
}

function toggleCheckbox(catId, childId) {
  categories.value = categories.value.map((cat) => {
    if (cat.id === catId && cat.children) {
      return {
        ...cat,
        children: cat.children.map((child) =>
          child.id === childId ? { ...child, checked: !child.checked } : child
        ),
      }
    }
    return cat
  })
}
</script>

<template>
  <aside class="sidebar">
    <div class="sidebar__search">
      <input
        v-model="categorySearch"
        type="text"
        class="sidebar__search-input"
        placeholder="请输入分类名称"
      />
      <svg class="sidebar__search-icon" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <circle cx="11" cy="11" r="8"/>
        <line x1="21" y1="21" x2="16.65" y2="16.65"/>
      </svg>
    </div>

    <ul class="sidebar__list">
      <li
        v-for="cat in categories"
        :key="cat.id"
        class="sidebar__item"
        :class="{ 'sidebar__item--active': cat.active }"
      >
        <button
          class="sidebar__item-header"
          :class="{ 'sidebar__item-header--expanded': cat.expanded }"
          type="button"
          @click="toggleCategory(cat.id)"
        >
          <span>{{ cat.name }}</span>
          <svg
            class="sidebar__arrow"
            :class="{ 'sidebar__arrow--expanded': cat.expanded }"
            width="12"
            height="12"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            stroke-width="2"
          >
            <polyline points="9 18 15 12 9 6"/>
          </svg>
        </button>

        <ul v-if="cat.children && cat.expanded" class="sidebar__sublist">
          <li v-for="child in cat.children" :key="child.id" class="sidebar__subitem">
            <label class="sidebar__checkbox-label">
              <input
                type="checkbox"
                :checked="child.checked"
                @change="toggleCheckbox(cat.id, child.id)"
              />
              <span class="sidebar__checkbox-custom"></span>
              <span class="sidebar__subitem-text">{{ child.name }}</span>
            </label>
          </li>
        </ul>
      </li>
    </ul>
  </aside>
</template>

<style scoped>
.sidebar {
  width: var(--sidebar-width);
  flex-shrink: 0;
  background: var(--color-white);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  padding: 16px;
  align-self: flex-start;
}

.sidebar__search {
  position: relative;
  margin-bottom: 16px;
}

.sidebar__search-input {
  width: 100%;
  padding: 10px 36px 10px 14px;
  border: 1px solid var(--color-border);
  border-radius: var(--radius-lg);
  font-size: 13px;
  outline: none;
  color: var(--color-text);
  box-sizing: border-box;
}

.sidebar__search-input:focus {
  border-color: var(--color-primary);
}

.sidebar__search-input::placeholder {
  color: var(--color-text-muted);
}

.sidebar__search-icon {
  position: absolute;
  right: 12px;
  top: 50%;
  transform: translateY(-50%);
  color: var(--color-text-muted);
  pointer-events: none;
}

.sidebar__list {
  list-style: none;
  margin: 0;
  padding: 0;
}

.sidebar__item {
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  margin-bottom: 8px;
  overflow: hidden;
}

.sidebar__item--active {
  border-color: var(--color-primary);
}

.sidebar__item-header {
  width: 100%;
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 12px 14px;
  background: var(--color-white);
  border: none;
  font-size: 14px;
  color: var(--color-text);
  cursor: pointer;
  text-align: left;
  transition: background 0.2s;
}

.sidebar__item--active .sidebar__item-header {
  color: var(--color-primary);
  font-weight: 500;
}

.sidebar__item-header:hover {
  background: #fafafa;
}

.sidebar__arrow {
  transition: transform 0.2s;
  flex-shrink: 0;
  color: var(--color-text-muted);
}

.sidebar__arrow--expanded {
  transform: rotate(90deg);
}

.sidebar__sublist {
  list-style: none;
  margin: 0;
  padding: 4px 0 8px;
  border-top: 1px solid var(--color-border);
}

.sidebar__subitem {
  padding: 0;
}

.sidebar__checkbox-label {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 14px 8px 20px;
  cursor: pointer;
  font-size: 13px;
  color: var(--color-text-secondary);
  transition: background 0.2s;
}

.sidebar__checkbox-label:hover {
  background: #fafafa;
}

.sidebar__checkbox-label input {
  display: none;
}

.sidebar__checkbox-custom {
  width: 16px;
  height: 16px;
  border: 1px solid var(--color-border);
  border-radius: 3px;
  flex-shrink: 0;
  position: relative;
  transition: all 0.2s;
}

.sidebar__checkbox-label input:checked + .sidebar__checkbox-custom {
  background: var(--color-primary);
  border-color: var(--color-primary);
}

.sidebar__checkbox-label input:checked + .sidebar__checkbox-custom::after {
  content: '';
  position: absolute;
  left: 4px;
  top: 1px;
  width: 5px;
  height: 9px;
  border: solid white;
  border-width: 0 2px 2px 0;
  transform: rotate(45deg);
}

.sidebar__subitem-text {
  line-height: 1.4;
}
</style>
