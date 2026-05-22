<script setup>
import AppHeader from '../components/AppHeader.vue'
import AppFooter from '../components/AppFooter.vue'
import FloatingActions from '../components/FloatingActions.vue'
import ToastNotification from '../components/ToastNotification.vue'
import ChatModal from '../components/ChatModal.vue'
import NotifyModal from '../components/NotifyModal.vue'
</script>

<template>
  <div class="layout">
    <AppHeader />
    <router-view v-slot="{ Component }">
      <transition name="page-fade" mode="out-in">
        <component :is="Component" />
      </transition>
    </router-view>
    <AppFooter />
    <FloatingActions />
    <ToastNotification />
    <ChatModal />
    <NotifyModal />
  </div>
</template>

<style scoped>
.layout {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}

.page-fade-enter-active,
.page-fade-leave-active {
  transition: opacity 0.25s ease, transform 0.25s ease;
}

.page-fade-enter-from {
  opacity: 0;
  transform: translateY(8px);
}

.page-fade-leave-to {
  opacity: 0;
  transform: translateY(-8px);
}
</style>
