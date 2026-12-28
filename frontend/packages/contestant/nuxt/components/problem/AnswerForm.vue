<script setup lang="ts">
import { computed, ref } from "vue";
import MarkdownContent from "@ictsc/ui/components/MarkdownContent.vue";
import { answerLength, type AttachmentFile } from "@ictsc/ui/attachments";
import TabHint from "@ictsc/ui/components/TabHint.vue";
import UiIcon from "@ictsc/ui/components/UiIcon.vue";
import { useTabIndent } from "@ictsc/ui/textarea";
import AnswerAttachments from "./AnswerAttachments.vue";
import AnswerConfirmDialog from "./AnswerConfirmDialog.vue";
import AnswerResizer from "./AnswerResizer.vue";
import DraftConflict from "./DraftConflict.vue";
import type { Draft } from "~/features/draft";

const body = defineModel<string>("body", { required: true });
const attachments = defineModel<AttachmentFile[]>("attachments", {
  default: () => [],
});
/** Answer panel width in pixels; undefined keeps the layout default. */
const width = defineModel<number | undefined>("width");
/** Answer field height in pixels; undefined keeps the layout default. */
const height = defineModel<number | undefined>("height");
const props = defineProps<{
  /** The content grid, whose width bounds the answer panel. */
  container?: HTMLElement | null;
  /** Answers are being accepted now. */
  open: boolean;
  sending: boolean;
  submitted: boolean;
  /** Seconds until the team can answer again; 0 when not cooling down. */
  cooldownSeconds: number;
  /** ISO time of the last draft save in this browser. */
  savedAt: string;
  saveError: string;
  /** Different texts saved by other tabs, to choose from. */
  otherDrafts?: readonly Draft[];
  actionError?: unknown;
  /** Characters allowed, not counting line breaks. */
  maxLength: number;
  allowAttachments: boolean;
}>();
const emit = defineEmits<{
  /** The text the contestant confirmed. */
  submit: [body: string];
  chooseDraft: [body: string];
}>();

const preview = ref(false);
const confirming = ref(false);
/** The text in the dialog; another tab may change the draft meanwhile. */
const confirmedBody = ref("");
const editor = ref<HTMLTextAreaElement | null>(null);
const previewBox = ref<HTMLElement | null>(null);
const { onKeydown, onBlur, hintVisible } = useTabIndent();
const length = computed(() => answerLength(body.value));
const remaining = computed(() => props.maxLength - length.value);
const canSubmit = computed(
  () =>
    props.open &&
    props.cooldownSeconds <= 0 &&
    !props.sending &&
    body.value.trim() !== "" &&
    remaining.value >= 0,
);
/** The editor and its preview share one size; undefined keeps the CSS one. */
const fieldStyle = computed(() =>
  height.value ? { height: `${height.value}px` } : undefined,
);

/**
 * Files dropped outside the attachment area are ignored, so the browser does
 * not open them and leave the page.
 */
function ignoreFileDrop(event: DragEvent) {
  if (event.defaultPrevented || !event.dataTransfer?.types.includes("Files"))
    return;
  event.preventDefault();
  event.dataTransfer.dropEffect = "none";
}
function askToConfirm() {
  if (!canSubmit.value) return;
  confirmedBody.value = body.value;
  confirming.value = true;
}
function confirm() {
  // The form shows progress and errors, so the dialog closes right away.
  confirming.value = false;
  emit("submit", confirmedBody.value);
}
</script>
<template>
  <section class="answer-section">
    <form
      class="answer-form"
      @submit.prevent="askToConfirm"
      @dragover="ignoreFileDrop"
      @drop="ignoreFileDrop"
    >
      <div class="answer-heading-row">
        <h2>回答</h2>
        <div class="answer-heading-tools">
          <p v-if="saveError" role="alert">{{ saveError }}</p>
          <span v-else-if="savedAt" class="draft-save-status">
            <button
              class="draft-save-icon"
              type="button"
              :aria-label="`このブラウザに保存済み ${new Date(savedAt).toLocaleTimeString('ja-JP')}`"
            >
              <svg
                aria-hidden="true"
                viewBox="0 0 24 24"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
              >
                <!-- Floppy disk with a check mark: saved in this browser. -->
                <path
                  d="M4 5.5A1.5 1.5 0 0 1 5.5 4h11l3.5 3.5v11a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 18.5z"
                />
                <path d="M8 4v4.5h7V4" />
                <path d="M9 14.5l2 2 4-4" />
              </svg>
            </button>
            <span class="draft-save-tooltip" role="tooltip">
              このブラウザに保存済み
              <time :datetime="savedAt">{{
                new Date(savedAt).toLocaleTimeString("ja-JP")
              }}</time>
            </span>
          </span>
          <button
            type="button"
            role="switch"
            class="answer-preview-switch"
            :class="{ 'is-on': preview }"
            :aria-checked="preview"
            aria-label="プレビュー"
            :title="preview ? '編集に戻る' : 'プレビューを表示'"
            @click="preview = !preview"
          >
            <span
              class="answer-preview-option"
              :class="{ 'is-active': !preview }"
              ><UiIcon name="pencil"
            /></span>
            <span
              class="answer-preview-option"
              :class="{ 'is-active': preview }"
              ><UiIcon name="eye"
            /></span>
          </button>
        </div>
      </div>
      <DraftConflict
        v-if="otherDrafts?.length"
        :body="body"
        :others="otherDrafts"
        :save-failed="!!saveError"
        :disabled="sending"
        @choose="emit('chooseDraft', $event)"
      />
      <label class="visually-hidden" for="answer">回答</label>
      <div
        class="answer-edit-area"
        :class="{ 'is-below-drafts': otherDrafts?.length }"
      >
        <div v-show="!preview" class="answer-editor">
          <textarea
            id="answer"
            ref="editor"
            v-model="body"
            rows="8"
            required
            :disabled="!open || sending"
            :aria-describedby="'answer-length'"
            :style="fieldStyle"
            placeholder="原因 / 実施した変更 / 復旧確認の結果を記入してください"
            @keydown="onKeydown"
            @blur="onBlur"
          />
          <TabHint :visible="hintVisible" />
        </div>
        <div
          v-if="preview"
          ref="previewBox"
          class="answer-preview"
          aria-label="回答のプレビュー"
          tabindex="0"
          :style="fieldStyle"
        >
          <MarkdownContent
            v-if="body.trim()"
            :source="body"
            block-external-images
            diagrams
          />
          <p v-else class="answer-preview-empty">回答が入力されていません</p>
        </div>
        <AnswerResizer
          v-model:width="width"
          v-model:height="height"
          :container="props.container ?? null"
          :field="preview ? previewBox : editor"
        />
      </div>
      <p
        id="answer-length"
        class="answer-length"
        :class="{ 'is-over': remaining < 0 }"
        aria-live="polite"
      >
        {{ length.toLocaleString() }} / {{ maxLength.toLocaleString() }} 文字
        <span class="visually-hidden">（改行を除く）</span>
      </p>
      <AnswerAttachments
        v-if="allowAttachments"
        v-model="attachments"
        v-model:width="width"
        :open="open"
        :sending="sending"
        :container="props.container ?? null"
      />
      <p v-else class="answer-no-attachments">
        この問題ではログを添付できません。必要なログは回答欄に記入してください。
      </p>
      <p v-if="submitted" role="status">回答を提出しました</p>
      <p v-if="cooldownSeconds" role="status" class="answer-cooldown">
        再提出まで
        <span class="numeric">{{ Math.floor(cooldownSeconds / 60) }}</span
        >分<span class="numeric">{{ cooldownSeconds % 60 }}</span
        >秒
      </p>
      <div class="answer-actions">
        <button class="button-primary button-submit" :disabled="!canSubmit">
          {{ sending ? "提出中…" : "回答を提出" }}
        </button>
      </div>
    </form>
    <div v-if="actionError" role="alert" class="state-message error-message">
      {{
        actionError instanceof Error ? actionError.message : String(actionError)
      }}
    </div>
    <AnswerConfirmDialog
      v-model:open="confirming"
      :body="confirmedBody"
      :attachments="attachments"
      :length="answerLength(confirmedBody)"
      :max-length="maxLength"
      :sending="sending"
      @confirm="confirm"
    />
  </section>
</template>
<style scoped>
.answer-no-attachments {
  margin: 16px 0 0;
  font-size: var(--type-caption);
  line-height: var(--leading-caption);
}
/* The same state label as the problem list and rail (styles.css). */
.answer-cooldown {
  margin: 8px 0 0;
  color: var(--accent);
  font-family: var(--sans-id);
  font-size: var(--type-caption);
  font-weight: 700;
  line-height: var(--leading-caption);
}
.answer-cooldown .numeric {
  font-weight: 600;
  line-height: 0;
}
.answer-heading-tools {
  display: flex;
  align-items: center;
  gap: 12px;
}
.answer-preview-switch {
  position: relative;
  display: inline-flex;
  padding: 3px;
  border: 1px solid var(--ink);
  border-radius: 0;
  background: transparent;
  cursor: pointer;
}
/* The knob slides under the active icon. */
.answer-preview-switch::before {
  content: "";
  position: absolute;
  top: 3px;
  left: 3px;
  width: 30px;
  height: 24px;
  border-radius: 0;
  background: var(--ink);
  transition: transform 0.15s;
}
.answer-preview-switch.is-on::before {
  transform: translateX(30px);
}
.answer-preview-switch:focus-visible {
  outline: 2px solid var(--accent);
  outline-offset: 2px;
}
.answer-preview-option {
  position: relative;
  width: 30px;
  height: 24px;
  display: grid;
  place-items: center;
  color: var(--muted);
  transition: color 0.15s;
}
.answer-preview-option.is-active {
  color: var(--paper);
}
.answer-preview-option :deep(.ui-icon) {
  width: 16px;
  height: 16px;
}
/* Beside the problem text the field fills the first screen: 256px above it,
   and 184px below for the length, the log attachments, the cooldown and the
   submit button. In whole 8px modules, and no higher than dragging allows. */
.answer-edit-area {
  --answer-above: 0px;
  --answer-height: max(
    240px,
    round(down, min(100vh - 440px - var(--answer-above), 70vh), 8px)
  );
}
/* The choice between two drafts, 192px and 16px below it, or 24px more where
   its text takes three lines. */
.answer-edit-area.is-below-drafts {
  --answer-above: 232px;
}
@media (max-width: 1000px) {
  .answer-edit-area {
    --answer-height: 240px;
  }
}
@media (max-width: 760px) {
  .answer-edit-area {
    --answer-height: 280px;
  }
}
.answer-editor textarea,
.answer-preview {
  height: var(--answer-height);
}
.answer-preview {
  min-height: 240px;
  max-height: 70vh;
  padding: calc(24px - 1px) 24px;
  overflow: auto;
  border: 1px solid var(--ink);
  overflow-wrap: anywhere;
}
/* Wraps the editor and its preview so the corner handle sits outside the
   box and stays visible in both modes. */
.answer-edit-area {
  position: relative;
}
.answer-editor {
  position: relative;
}
.answer-editor textarea {
  display: block;
  font-family: "IBM Plex Mono", "Noto Sans JP", monospace;
  /* The corner handle resizes both the panel width and this height, so the
     native corner is replaced by it. */
  resize: none;
}
.answer-preview :deep(.markdown > :first-child) {
  margin-top: 0;
}
.answer-preview-empty {
  color: var(--muted);
}
.answer-length {
  margin: 8px 0 0;
  font-size: var(--type-caption);
  text-align: right;
  font-variant-numeric: tabular-nums;
  line-height: var(--leading-caption);
}
.answer-length.is-over {
  color: var(--accent);
  font-weight: 700;
}
</style>
