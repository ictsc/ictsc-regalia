<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import type { Problem } from "~/features/models";
import { groupProblems } from "~/features/problem/group";
import { sectionLabel } from "~/features/problem/section";

const props = defineProps<{ problems: Problem[]; currentCode: string }>();

const groups = computed(() => groupProblems(props.problems));
const menu = ref<HTMLDetailsElement | null>(null);
const summary = ref<HTMLElement | null>(null);

function close() {
  if (menu.value) menu.value.open = false;
}
function onPointerDown(event: PointerEvent) {
  if (!menu.value?.contains(event.target as Node)) close();
}
function onKeydown(event: KeyboardEvent) {
  if (event.key !== "Escape" || !menu.value?.open) return;
  close();
  summary.value?.focus();
}
function onChoose(event: MouseEvent, code: string) {
  // A modified click opens another tab and leaves this page as it is.
  if (event.ctrlKey || event.metaKey || event.shiftKey) return;
  close();
  if (code === props.currentCode) summary.value?.focus();
  else focusOnMount = true;
}
onMounted(() => {
  document.addEventListener("pointerdown", onPointerDown);
  document.addEventListener("keydown", onKeydown);
  if (focusOnMount) summary.value?.focus();
  focusOnMount = false;
});
onBeforeUnmount(() => {
  document.removeEventListener("pointerdown", onPointerDown);
  document.removeEventListener("keydown", onKeydown);
});
</script>
<script lang="ts">
// Choosing a problem remounts the page, so the next switcher takes the focus.
let focusOnMount = false;
</script>
<template>
  <div class="problem-path">
    <NuxtLink class="problem-path-list" to="/problems">問題一覧</NuxtLink>
    <span aria-hidden="true">/</span>
    <details ref="menu" class="problem-switcher">
      <summary ref="summary">
        {{ currentCode
        }}<span class="visually-hidden">（問題を切り替える）</span>
      </summary>
      <nav class="problem-switcher-menu" aria-label="問題を切り替える">
        <section v-for="group in groups" :key="group.key">
          <h2>{{ sectionLabel(group.key) }}</h2>
          <NuxtLink
            v-for="p in group.problems"
            :key="p.code"
            :to="`/problems/${p.code}`"
            :aria-current="p.code === currentCode ? 'page' : undefined"
            @click="onChoose($event, p.code)"
            ><b>{{ p.code }}</b
            ><span>{{ p.title }}</span></NuxtLink
          >
        </section>
      </nav>
    </details>
  </div>
</template>
