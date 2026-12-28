<script setup lang="ts">
import { computed, onMounted } from "vue";
import { initializeTheme, useTheme } from "../theme";

const { preference, theme, toggle } = useTheme();
const label = computed(() =>
  preference.value === "system"
    ? "自動"
    : theme.value === "dark"
      ? "ダーク"
      : "ライト",
);
const description = computed(() =>
  preference.value === "system"
    ? `現在はOS設定の${theme.value === "dark" ? "ダーク" : "ライト"}テーマです。押すと${theme.value === "dark" ? "ライト" : "ダーク"}テーマに切り替えます`
    : `現在は${theme.value === "dark" ? "ダーク" : "ライト"}テーマです。押すとOS設定に戻します`,
);

onMounted(initializeTheme);
</script>

<template>
  <button
    class="theme-toggle"
    type="button"
    :title="description"
    :aria-label="`テーマ: ${label}（${description}）`"
    @click="toggle"
  >
    <span class="theme-toggle-text" aria-hidden="true"
      ><span class="theme-toggle-label"
        >テーマ<span class="theme-toggle-colon">: </span></span
      ><span>{{ label }}</span></span
    >
  </button>
</template>
