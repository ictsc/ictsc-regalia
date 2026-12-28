<script setup lang="ts">
import {
  downloadAttachment,
  formatBytes,
  type AttachmentFile,
} from "../attachments";
import UiIcon from "./UiIcon.vue";

defineProps<{ attachments: AttachmentFile[] }>();
</script>
<template>
  <ul class="attachment-list">
    <li v-for="attachment in attachments" :key="attachment.name">
      <details>
        <summary>
          <span class="attachment-name">{{ attachment.name }}</span>
          <small>{{ formatBytes(attachment.size) }}</small>
        </summary>
        <!-- Logs are shown as text only; Vue escapes the content. -->
        <pre class="attachment-content">{{ attachment.content }}</pre>
      </details>
      <button
        type="button"
        class="attachment-download"
        :aria-label="`${attachment.name} をダウンロード`"
        title="ダウンロード"
        @click="downloadAttachment(attachment)"
      >
        <UiIcon name="download" />
      </button>
    </li>
  </ul>
</template>
<style scoped>
.attachment-list {
  display: grid;
  gap: 8px;
  margin: 0;
  padding: 0;
  list-style: none;
}
.attachment-list li {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  align-items: start;
  gap: 8px;
  padding: calc(8px - 1px) 12px;
  border: 1px solid var(--line-light);
}
/* As tall as the download button. The room is padding, not line height: the
   triangle's face makes the line a little taller in WebKit, and the minimum
   height takes that up. */
.attachment-list summary {
  min-height: 32px;
  padding-top: 4px;
  line-height: var(--leading-body);
  cursor: pointer;
}
.attachment-name {
  margin-right: 8px;
  font-family: var(--mono);
  overflow-wrap: anywhere;
}
/* The name's face and the small size must not make the line taller. */
.attachment-list summary :is(.attachment-name, small) {
  line-height: 0;
}
.attachment-content {
  max-height: 360px;
  margin: 8px 0 0;
  padding: calc(12px - 1px) 12px;
  overflow: auto;
  border: 1px solid var(--line-light);
  font-family: var(--mono);
  font-size: var(--type-caption);
  line-height: var(--leading-caption);
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}
.attachment-download {
  width: 32px;
  height: 32px;
  display: inline-grid;
  place-items: center;
  padding: 0;
  border: 1px solid transparent;
  background: transparent;
  color: var(--ink);
  cursor: pointer;
}
.attachment-download:hover,
.attachment-download:focus-visible {
  border-color: var(--ink);
  outline: none;
}
</style>
