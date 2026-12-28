<script setup lang="ts">
defineProps<{ visible: boolean }>();
</script>
<template>
  <Transition name="tab-hint">
    <p v-if="visible" class="tab-hint" role="status">
      ヒント: Esc で入力欄からフォーカスが外れます
    </p>
  </Transition>
</template>
<style scoped>
.tab-hint {
  position: absolute;
  z-index: 5;
  right: 8px;
  bottom: 8px;
  margin: 0;
  padding: 8px 12px;
  background: var(--ink);
  color: var(--paper);
  font-size: var(--type-caption);
  line-height: var(--leading-caption);
  pointer-events: none;
}
.tab-hint-enter-active,
.tab-hint-leave-active {
  transition: opacity 0.2s;
}
.tab-hint-enter-from,
.tab-hint-leave-to {
  opacity: 0;
}
</style>
