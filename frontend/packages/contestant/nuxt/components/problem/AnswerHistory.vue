<script setup lang="ts">
import MarkdownContent from "@ictsc/ui/components/MarkdownContent.vue";
import AttachmentList from "@ictsc/ui/components/AttachmentList.vue";
import RequestState from "@ictsc/ui/components/RequestState.vue";
import { computed } from "vue";
import type { Answer, AnswerContent } from "~/features/answer";

const props = defineProps<{
  problemCode: string;
  answers: readonly Answer[];
  selectedAnswerNumber: number | null;
  /** The answer chosen with `?answer=`; empty until it is loaded. */
  selectedAnswer?: AnswerContent | null;
  selectedAnswerError?: unknown;
  /** Results stay hidden until the final reveal (secondary qualifier mode). */
  resultsHidden?: boolean;
}>();
defineEmits<{ retry: []; rendered: [] }>();

const selected = computed(() =>
  props.answers.find((answer) => answer.id === props.selectedAnswerNumber),
);
const formatTime = (time: string) => new Date(time).toLocaleString("ja-JP");
const pendingLabel = computed(() =>
  props.resultsHidden ? "提出済み" : "採点中",
);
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
                hash: '#selected-answer',
              }"
              :aria-label="`回答 #${a.id} の内容を確認する`"
              :aria-current="selectedAnswerNumber === a.id ? 'true' : undefined"
            >
              <span class="numeric">#{{ a.id }}</span> を見る
            </NuxtLink>
          </td>
          <td class="numeric">
            {{ formatTime(a.submittedAt) }}
          </td>
          <td>
            <span :class="{ numeric: a.score }">{{
              a.score?.score ?? pendingLabel
            }}</span>
          </td>
        </tr>
      </tbody>
    </table>
    <article
      v-if="selectedAnswerNumber != null"
      id="selected-answer"
      class="selected-answer"
      aria-live="polite"
      aria-labelledby="selected-answer-heading"
    >
      <h3 id="selected-answer-heading">
        提出 <span class="numeric">#{{ selectedAnswerNumber }}</span
        ><template v-if="selected"
          >・<time class="numeric" :datetime="selected.submittedAt">{{
            formatTime(selected.submittedAt)
          }}</time
          >・<template v-if="selected.score"
            ><span class="numeric">{{ selected.score.score }}</span
            >点</template
          ><template v-else>{{ pendingLabel }}</template></template
        >
      </h3>
      <RequestState
        :pending="!selectedAnswer"
        :error="selectedAnswerError"
        @retry="$emit('retry')"
      >
        <div v-if="selectedAnswer" class="reading-copy">
          <MarkdownContent
            :source="selectedAnswer.answerBody"
            block-external-images
            diagrams
            @rendered="$emit('rendered')"
          />
          <template v-if="selectedAnswer.attachments.length">
            <h4 class="answer-history-attachments">添付したログ</h4>
            <AttachmentList :attachments="selectedAnswer.attachments" />
          </template>
        </div>
      </RequestState>
    </article>
  </section>
</template>
<style scoped>
/* The frame reaches 12px into the gutters, so the answer's text and tables
   keep to the same column lines as the problem text. */
.selected-answer {
  margin: 24px -12px 0;
  padding: calc(24px - 1px) calc(12px - 1px);
  border: 1px solid var(--ink);
  scroll-margin-top: 24px;
}
.selected-answer h3 {
  margin: 0;
  font-family: var(--sans-id);
  font-size: var(--type-body);
  font-weight: 700;
  line-height: var(--leading-body);
}
.selected-answer .numeric {
  line-height: 0;
}
.selected-answer > .reading-copy {
  margin-top: 16px;
}
.answer-history-attachments {
  margin: 24px 0 8px;
  font-family: var(--sans-id);
  font-size: var(--type-body);
  line-height: var(--leading-body);
}
</style>
