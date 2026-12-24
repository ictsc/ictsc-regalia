<script setup lang="ts">
import { onMounted } from "vue";
import { initializeGridOverlay, useGridOverlay } from "../grid-overlay";

// The contestant site centers its page; the admin screen is anchored to the
// left edge and wider. The overlay follows the same frame.
withDefaults(defineProps<{ anchor?: "center" | "start" }>(), {
  anchor: "center",
});

const { visible } = useGridOverlay();

onMounted(initializeGridOverlay);
</script>

<template>
  <div
    v-if="visible"
    class="grid-overlay"
    :class="`is-${anchor}`"
    aria-hidden="true"
  >
    <div class="grid-overlay-frame">
      <span v-for="column in 12" :key="column" class="grid-overlay-column" />
    </div>
    <p class="grid-overlay-legend">
      <span class="grid-overlay-columns" /> columns / 8px module · Shift+G
    </p>
  </div>
</template>

<style scoped>
/* The overlay covers the whole document and scrolls with it, so the module
   lines stay on the content's 8px steps. */
:global(body:has(.grid-overlay)) {
  position: relative;
  min-height: 100vh;
}
.grid-overlay {
  position: absolute;
  z-index: 1000;
  inset: 0;
  pointer-events: none;
  /* The 8px module, faint enough to read the page through it. */
  background-image: repeating-linear-gradient(
    to bottom,
    transparent 0 7px,
    color-mix(in srgb, var(--accent) 10%, transparent) 7px 8px
  );
}
.grid-overlay-frame {
  width: min(100%, var(--page-max-width));
  height: 100%;
  margin-inline: auto;
  padding-inline: var(--page-gutter);
  display: grid;
  grid-template-columns: repeat(var(--grid-columns), minmax(0, 1fr));
  column-gap: var(--grid-gutter);
}
.is-start .grid-overlay-frame {
  width: min(100%, var(--admin-max-width, var(--page-max-width)));
  margin-inline: 0;
}
.grid-overlay-column {
  background: color-mix(in srgb, var(--accent) 8%, transparent);
  box-shadow:
    inset 1px 0 color-mix(in srgb, var(--accent) 50%, transparent),
    inset -1px 0 color-mix(in srgb, var(--accent) 50%, transparent);
}
/* Columns past the current count (8 on tablets, 4 on phones) are not
   drawn. */
.grid-overlay-column:nth-child(n + 5) {
  display: var(--grid-overlay-beyond-4, block);
}
.grid-overlay-column:nth-child(n + 9) {
  display: var(--grid-overlay-beyond-8, block);
}
@media (max-width: 1000px) {
  .grid-overlay {
    --grid-overlay-beyond-8: none;
  }
}
@media (max-width: 760px) {
  .grid-overlay {
    --grid-overlay-beyond-4: none;
  }
}
.grid-overlay-legend {
  position: fixed;
  right: 8px;
  bottom: 8px;
  margin: 0;
  padding: 4px 8px;
  background: var(--accent-surface);
  color: #ffffff;
  font-family: var(--mono);
  font-size: var(--type-caption);
  line-height: var(--leading-caption);
}
.grid-overlay-columns::before {
  content: "12";
}
@media (max-width: 1000px) {
  .grid-overlay-columns::before {
    content: "8";
  }
}
@media (max-width: 760px) {
  .grid-overlay-columns::before {
    content: "4";
  }
}
</style>
