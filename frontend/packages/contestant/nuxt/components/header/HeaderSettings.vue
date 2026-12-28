<script setup lang="ts">
import { onMounted } from "vue";
import UiIcon from "@ictsc/ui/components/UiIcon.vue";
import { initializeTheme, useTheme } from "@ictsc/ui/theme";
import PopoverMenu from "~/components/PopoverMenu.vue";

defineProps<{
  teamName?: string;
  signingOut?: boolean;
  signOutError?: string;
  routeKey?: string;
}>();
defineEmits<{ signOut: [] }>();

const { preference, setPreference } = useTheme();
onMounted(initializeTheme);
const themes = [
  { value: "system", label: "自動" },
  { value: "light", label: "明るい" },
  { value: "dark", label: "暗い" },
] as const;
</script>
<template>
  <PopoverMenu class="header-settings" label="設定" :route-key="routeKey">
    <template #trigger><UiIcon name="gear" /></template>
    <section class="popover-section">
      <p v-if="teamName" class="popover-heading settings-team">
        {{ teamName }}
      </p>
      <NuxtLink class="popover-row" to="/profile">プロフィール</NuxtLink>
    </section>
    <section class="popover-section" role="group" aria-label="表示の明暗">
      <h2 class="popover-heading">表示の明暗</h2>
      <button
        v-for="theme in themes"
        :key="theme.value"
        type="button"
        class="popover-row theme-choice"
        :aria-pressed="preference === theme.value"
        @click="setPreference(theme.value)"
      >
        {{ theme.label }}
      </button>
    </section>
    <section class="popover-section">
      <button
        type="button"
        class="popover-row"
        :disabled="signingOut"
        @click="$emit('signOut')"
      >
        {{ signingOut ? "処理中…" : "ログアウト" }}
      </button>
      <p v-if="signOutError" class="popover-row settings-error" role="alert">
        {{ signOutError }}
      </p>
    </section>
  </PopoverMenu>
</template>
<style scoped>
.settings-team {
  overflow-wrap: anywhere;
}
/* Marked like the choices of the demo ranking menu. */
.theme-choice::before {
  content: "○" / "";
  width: 1em;
  font-family: var(--mono);
}
.theme-choice[aria-pressed="true"] {
  font-weight: 700;
}
.theme-choice[aria-pressed="true"]::before {
  content: "●" / "";
}
.settings-error {
  color: var(--accent);
  font-size: var(--type-caption);
}
</style>
