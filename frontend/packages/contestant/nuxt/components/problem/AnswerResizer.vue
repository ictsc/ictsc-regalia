<script setup lang="ts">
import { ref } from "vue";
import {
  answerHeightVh,
  clampFieldHeight,
  clampAnswerWidth,
  minAnswerHeight,
} from "~/features/problem/answer-width";

/**
 * One corner handle for a field: dragging it resizes the panel's width and
 * the field's height at once (down-left grows both). It replaces the old
 * column-edge bar and the textarea's native corner.
 */
const width = defineModel<number | undefined>("width");
const height = defineModel<number | undefined>("height");
const props = withDefaults(
  defineProps<{
    /** The content grid, whose width bounds the answer panel. */
    container: HTMLElement | null;
    /** The field, whose current height starts the drag. */
    field: HTMLElement | null;
    /** Shortest field height; defaults to the answer editor's minimum. */
    minHeight?: number;
    /** Highest field height as a viewport fraction; defaults to 70vh. */
    maxHeightVh?: number;
    /** The field's name, for the screen reader and the title. */
    name?: string;
  }>(),
  { minHeight: minAnswerHeight, maxHeightVh: answerHeightVh, name: "回答欄" },
);

const step = 24;
const dragging = ref(false);
function currentWidth() {
  if (width.value != null) return width.value;
  const panel = props.container?.querySelector<HTMLElement>(".answer-section");
  if (!panel) return 0;
  // The panel reaches out of its column by its margins; the width is the
  // column's, or the panel would jump when the drag starts.
  const { marginLeft, marginRight } = getComputedStyle(panel);
  return (
    panel.offsetWidth +
    (Number.parseFloat(marginLeft) || 0) +
    (Number.parseFloat(marginRight) || 0)
  );
}
function setWidth(next: number) {
  width.value = clampAnswerWidth(next, props.container?.clientWidth ?? next);
}
function setHeight(next: number) {
  height.value = clampFieldHeight(
    next,
    undefined,
    props.minHeight,
    props.maxHeightVh,
  );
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
    :aria-label="`${props.name}の大きさ（ドラッグで幅と高さ、矢印キーで微調整、ダブルクリックで元に戻す）`"
    :aria-valuenow="width"
    tabindex="0"
    :title="`ドラッグで${props.name}の幅と高さを変更（ダブルクリックで元に戻す）`"
    @pointerdown="onPointerDown"
    @keydown="onKeydown"
    @dblclick="
      width = undefined;
      height = undefined;
    "
  />
</template>
<style scoped>
/* A 22px hit area on the field's bottom-left corner; the answer panel keeps
   padding there, so it never covers text. */
.answer-resizer {
  position: absolute;
  left: 0;
  bottom: 0;
  width: 22px;
  height: 22px;
  cursor: nesw-resize;
  touch-action: none;
  z-index: 3;
}
/* The grip in ink is always visible; interacting grows it before it
   accents, so the state never relies on color alone. */
.answer-resizer::after {
  content: "";
  position: absolute;
  left: 3px;
  bottom: 3px;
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
