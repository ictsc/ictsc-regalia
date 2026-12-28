<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from "vue";

/**
 * A button that opens a panel under the top bar. The clock, the notices and
 * the settings are all this, so they open and close alike: on a press outside, on
 * Escape, on following a link, and when another one opens.
 */
const props = defineProps<{
  /** Names the button, whose own text is an icon or a bare time. */
  label: string;
  /** Shown on hover instead of the name. */
  title?: string;
  /** Under the middle of the bar instead of at the page's right margin. */
  centered?: boolean;
  /** Closes the panel whenever it changes. */
  routeKey?: string;
}>();

const root = ref<HTMLDetailsElement | null>(null);
function close() {
  if (root.value) root.value.open = false;
}
function onPointerDown(event: PointerEvent) {
  if (!root.value?.contains(event.target as Node)) close();
}
function onKeyDown(event: KeyboardEvent) {
  if (event.key !== "Escape" || !root.value?.open) return;
  const focused = root.value.contains(document.activeElement);
  close();
  if (focused) root.value.querySelector("summary")?.focus();
}
function onPanelClick(event: MouseEvent) {
  if ((event.target as Element).closest("a")) close();
}
onMounted(() => {
  document.addEventListener("pointerdown", onPointerDown);
  document.addEventListener("keydown", onKeyDown);
});
onBeforeUnmount(() => {
  document.removeEventListener("pointerdown", onPointerDown);
  document.removeEventListener("keydown", onKeyDown);
});
watch(() => props.routeKey, close);
</script>
<template>
  <details ref="root" class="popover" name="header-popover">
    <summary
      class="popover-trigger"
      :aria-label="label"
      :title="title ?? label"
    >
      <slot name="trigger" />
    </summary>
    <div
      class="popover-panel"
      :class="{ 'is-centered': centered }"
      @click="onPanelClick"
    >
      <slot />
    </div>
  </details>
</template>
<style>
.popover-trigger {
  position: relative;
  display: grid;
  place-items: center;
  width: 40px;
  height: var(--header-height);
  cursor: pointer;
  list-style: none;
}
.popover-trigger::-webkit-details-marker {
  display: none;
}
.popover-trigger svg.ui-icon {
  width: 24px;
  height: 24px;
}
.popover[open] > .popover-trigger {
  box-shadow: inset 0 -2px var(--ink);
}
.popover-trigger:focus-visible,
.popover-row:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: -2px;
}
/* Placed against the top bar, ending on the page's right margin. */
.popover-panel {
  position: absolute;
  z-index: 70;
  top: var(--header-height);
  right: var(--page-gutter);
  width: min(360px, 100% - 2 * var(--page-gutter));
  max-height: calc(100vh - var(--header-height) - 16px);
  overflow-y: auto;
  border: 1px solid var(--ink);
  background: var(--paper);
  text-align: left;
}
.popover-panel.is-centered {
  right: auto;
  width: min(400px, 100% - 2 * var(--page-gutter));
  left: 50%;
  transform: translateX(-50%);
}
.popover-section + .popover-section {
  border-top: 1px solid var(--line-light);
}
.popover-heading {
  margin: 0;
  padding: 12px 16px 4px;
  font-size: var(--type-caption);
  font-weight: 700;
  line-height: var(--leading-caption);
}
.popover-row {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  min-height: 48px;
  margin: 0;
  padding: 12px 16px;
  border: 0;
  background: none;
  color: inherit;
  font-size: var(--type-body);
  font-weight: 500;
  line-height: var(--leading-body);
  text-align: left;
  overflow-wrap: anywhere;
}
a.popover-row,
button.popover-row {
  cursor: pointer;
}
a.popover-row:hover,
button.popover-row:not(:disabled):hover {
  text-decoration: underline;
  text-underline-offset: 4px;
}
.popover-row small {
  display: block;
  font-size: var(--type-caption);
  font-weight: 400;
  line-height: var(--leading-caption);
}
</style>
