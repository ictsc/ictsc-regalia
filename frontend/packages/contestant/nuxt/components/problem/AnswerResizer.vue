<script setup lang="ts">
import { ref } from "vue";
import {
  clampAnswerHeight,
  clampAnswerWidth,
  minAnswerHeight,
} from "~/features/problem/answer-width";

/**
 * One corner handle for the answer panel: dragging it resizes the panel's
 * width and the answer field's height at once (down-left grows both). It
 * replaces the old column-edge bar and the textarea's native corner.
 */
const width = defineModel<number | undefined>("width");
const height = defineModel<number | undefined>("height");
const props = defineProps<{
  /** The content grid, whose width bounds the answer panel. */
  container: HTMLElement | null;
  /** The answer field, whose current height starts the drag. */
  field: HTMLElement | null;
}>();

const step = 24;
const dragging = ref(false);
function currentWidth() {
  return (
    width.value ??
    props.container?.querySelector<HTMLElement>(".answer-section")
      ?.offsetWidth ??
    0
  );
}
function setWidth(next: number) {
  width.value = clampAnswerWidth(next, props.container?.clientWidth ?? next);
}
function setHeight(next: number) {
  height.value = clampAnswerHeight(next);
}
function onPointerDown(event: PointerEvent) {
  if (event.button !== 0) return;
  event.preventDefault();
  const handle = event.currentTarget as HTMLElement;
  handle.setPointerCapture(event.pointerId);
  const startX = event.clientX;
  const startY = event.clientY;
  const startWidth = currentWidth();
  const startHeight =
    (height.value ?? props.field?.offsetHeight) || minAnswerHeight;
  const move = (moveEvent: PointerEvent) => {
    // Dragging left widens the panel and dragging down grows the field.
    setWidth(startWidth + startX - moveEvent.clientX);
    setHeight(startHeight + moveEvent.clientY - startY);
  };
  const stop = () => {
    handle.removeEventListener("pointermove", move);
    handle.removeEventListener("pointerup", stop);
    handle.removeEventListener("pointercancel", stop);
    document.body.classList.remove("is-resizing-answer");
    dragging.value = false;
  };
  handle.addEventListener("pointermove", move);
  handle.addEventListener("pointerup", stop);
  handle.addEventListener("pointercancel", stop);
  document.body.classList.add("is-resizing-answer");
  dragging.value = true;
}
function onKeydown(event: KeyboardEvent) {
  if (event.key === "ArrowLeft") setWidth(currentWidth() + step);
  else if (event.key === "ArrowRight") setWidth(currentWidth() - step);
  else if (event.key === "ArrowUp") setHeight(currentHeight() + step);
  else if (event.key === "ArrowDown") setHeight(currentHeight() - step);
  else if (event.key === "Home" || event.key === "Escape") {
    width.value = undefined;
    height.value = undefined;
  } else return;
  event.preventDefault();
}
function currentHeight() {
  // While the preview is shown the editor is display:none and reports 0,
  // so fall back to the editor's default min-height.
  return (height.value ?? props.field?.offsetHeight) || minAnswerHeight;
}
</script>
<template>
  <div
    class="answer-resizer"
    :class="{ 'is-dragging': dragging }"
    role="separator"
    aria-label="回答欄の大きさ（ドラッグで幅と高さ、矢印キーで微調整、ダブルクリックで元に戻す）"
    :aria-valuenow="width"
    tabindex="0"
    title="ドラッグで回答欄の幅と高さを変更（ダブルクリックで元に戻す）"
    @pointerdown="onPointerDown"
    @keydown="onKeydown"
    @dblclick="
      width = undefined;
      height = undefined;
    "
  />
</template>
<style scoped>
/* A 22px hit area attached just below the box's bottom-left corner, fully
   outside the answer field so it never overlaps the text. */
.answer-resizer {
  position: absolute;
  left: 0;
  bottom: -22px;
  width: 22px;
  height: 22px;
  cursor: nesw-resize;
  touch-action: none;
  z-index: 3;
}
/* The grip in ink is always visible; it grows downward from the box's
   corner before it accents, so the state never relies on color alone. */
.answer-resizer::after {
  content: "";
  position: absolute;
  top: 0;
  left: 3px;
  width: 12px;
  height: 12px;
  border-left: 2px solid var(--ink);
  border-bottom: 2px solid var(--ink);
  transition:
    width 0.12s,
    height 0.12s,
    border-width 0.12s;
}
.answer-resizer:hover::after,
.answer-resizer:focus-visible::after,
.answer-resizer.is-dragging::after {
  width: 18px;
  height: 18px;
  border-left-width: 3px;
  border-bottom-width: 3px;
  border-color: var(--accent);
}
.answer-resizer:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 1px;
}
</style>
