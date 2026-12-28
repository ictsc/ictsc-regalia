<script setup lang="ts">
import { answerLength } from "@ictsc/ui/attachments";
import type { Draft } from "~/features/draft";

/** Asks which text to keep once tabs hold different drafts of one answer. */
defineProps<{
  /** The text shown in this tab. */
  body: string;
  /** The texts other tabs saved. */
  others: readonly Draft[];
  /** The text shown in this tab could not be saved. */
  saveFailed: boolean;
  disabled: boolean;
}>();
defineEmits<{ choose: [body: string] }>();
</script>
<template>
  <section class="draft-conflict" aria-label="下書きの選択">
    <p role="alert">
      <strong>別のタブに内容の異なる下書きがあります。</strong
      ><template v-if="!saveFailed">このタブの下書きも保存済みです。</template
      >使う下書きを選ぶと、ほかは削除されます。
    </p>
    <button
      type="button"
      class="button-secondary"
      :disabled="disabled"
      @click="$emit('choose', body)"
    >
      このタブの下書きを使う
    </button>
    <div v-for="draft in others" :key="draft.body">
      <details>
        <summary>
          別のタブの下書き（<time class="numeric" :datetime="draft.savedAt">{{
            new Date(draft.savedAt).toLocaleTimeString("ja-JP")
          }}</time
          >、{{ answerLength(draft.body).toLocaleString() }} 文字）
        </summary>
        <!-- Shown as text only; Vue escapes the content. -->
        <pre>{{ draft.body }}</pre>
      </details>
      <button
        type="button"
        class="button-secondary"
        :disabled="disabled"
        @click="$emit('choose', draft.body)"
      >
        別のタブの下書きを使う
      </button>
    </div>
  </section>
</template>
<style scoped>
/* A framed box above the answer field: 16px in, text in 24px lines, and
   buttons as tall as the dialogs'. */
.draft-conflict {
  display: grid;
  gap: 8px;
  margin-bottom: 16px;
  padding: calc(16px - 1px) 16px;
  border: 1px solid var(--accent);
  font-family: var(--sans-id);
  font-size: var(--type-caption);
  line-height: var(--leading-body);
}
.draft-conflict p {
  margin: 0;
}
.draft-conflict strong {
  color: var(--accent);
}
.draft-conflict button {
  width: 100%;
  min-height: 32px;
  font-size: var(--type-caption);
  font-weight: 600;
}
/* The room is padding, not line height: the triangle's face makes the line a
   little taller in WebKit, and the minimum height takes that up. */
.draft-conflict summary {
  min-height: 32px;
  padding-top: 4px;
  cursor: pointer;
}
.draft-conflict summary:hover,
.draft-conflict summary:focus-visible {
  text-decoration: underline;
  text-underline-offset: 4px;
}
.draft-conflict time {
  line-height: 0;
}
.draft-conflict pre {
  max-height: 240px;
  margin: 0 0 8px;
  overflow: auto;
  font-family: var(--mono);
  line-height: var(--leading-body);
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
</style>
