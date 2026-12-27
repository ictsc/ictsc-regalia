<script setup lang="ts">
import MarkdownContent from "@ictsc/ui/components/MarkdownContent.vue";
import AttachmentList from "@ictsc/ui/components/AttachmentList.vue";
import RequestState from "@ictsc/ui/components/RequestState.vue";
import type { Answer, AnswerContent } from "~/features/answer";

defineProps<{
  problemCode: string;
  answers: readonly Answer[];
  selectedAnswerNumber: number | null;
  /** The answer chosen with `?answer=`; empty until it is loaded. */
  selectedAnswer?: AnswerContent | null;
  selectedAnswerError?: unknown;
  /** Results stay hidden until the final reveal (secondary qualifier mode). */
  resultsHidden?: boolean;
}>();
defineEmits<{ retry: [] }>();
</script>
<template>
  <section
    id="answer-history"
    class="content-section"
    aria-labelledby="answer-history-heading"
  >
    <h2 id="answer-history-heading">提出履歴</h2>
    <p v-if="!answers.length">提出はありません。</p>
    <table v-else class="data-table">
      <thead>
        <tr>
          <th>回答</th>
          <th>提出日時</th>
          <th>得点</th>
        </tr>
      </thead>
      <tbody>
        <tr v-for="a in answers" :key="a.id">
          <td>
            <NuxtLink
              :to="{
                path: `/problems/${problemCode}`,
                query: { answer: String(a.id) },
                hash: '#answer-history',
              }"
              :aria-label="`回答 #${a.id} の内容を確認する`"
              :aria-current="selectedAnswerNumber === a.id ? 'true' : undefined"
            >
              <span class="numeric">#{{ a.id }}</span> を見る
            </NuxtLink>
          </td>
          <td class="numeric">
            {{ new Date(a.submittedAt).toLocaleString("ja-JP") }}
          </td>
          <td>
            <span :class="{ numeric: a.score }">{{
              a.score?.score ?? (resultsHidden ? "提出済み" : "採点中")
            }}</span>
          </td>
        </tr>
      </tbody>
    </table>
    <div
      v-if="selectedAnswerNumber != null"
      class="reading-copy"
      aria-live="polite"
    >
      <RequestState
        :pending="!selectedAnswer"
        :error="selectedAnswerError"
        @retry="$emit('retry')"
      >
        <template v-if="selectedAnswer">
          <MarkdownContent
            :source="selectedAnswer.answerBody"
            block-external-images
            diagrams
          />
          <template v-if="selectedAnswer.attachments.length">
            <h3 class="answer-history-attachments">添付したログ</h3>
            <AttachmentList :attachments="selectedAnswer.attachments" />
          </template>
        </template>
      </RequestState>
    </div>
  </section>
</template>
<style scoped>
.answer-history-attachments {
  margin: 24px 0 8px;
  font-family: var(--sans-id);
  font-size: var(--type-body);
  line-height: var(--leading-body);
}
</style>
