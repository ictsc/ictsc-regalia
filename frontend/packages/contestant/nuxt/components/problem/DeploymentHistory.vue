<script setup lang="ts">
import { computed } from "vue";
import { deploymentStatusLabels, type Deployment } from "~/features/deployment";
import { redeployNotice, type RedeployRule } from "~/features/problem/redeploy";

const props = defineProps<{
  deployments: Deployment[];
  rule: RedeployRule;
  /** A redeploy request is being sent. */
  deploying: boolean;
  /** The deployment event stream is reconnecting. */
  streamError: boolean;
  /** Deployments may have been missed since the list arrived. */
  listStale: boolean;
  resetDisabled: boolean;
}>();
defineEmits<{ reset: [] }>();
// Without year and seconds it fits two columns on one line.
const timeFormat = new Intl.DateTimeFormat("ja-JP", {
  month: "numeric",
  day: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});
const notice = computed(() =>
  redeployNotice(props.rule, props.listStale ? null : props.deployments.length),
);
const noticeHeld = computed(
  () =>
    props.listStale &&
    props.rule.redeployable &&
    props.rule.penaltyThreshold !== null,
);
</script>
<template>
  <section class="content-section deployment-section">
    <h2>再展開</h2>
    <p v-if="rule.penaltyThreshold !== null" class="deployment-limit">
      <span>減点なしの上限: </span
      ><b
        ><span class="numeric">{{ rule.penaltyThreshold }}</span
        >回</b
      >
    </p>
    <p class="deployment-notice" :class="{ 'is-held': noticeHeld }">
      {{ notice }}
    </p>
    <!-- Kept in the reading column, away from the answer submit button; the
         dialog still asks before anything is reset. -->
    <div class="deployment-reset">
      <button
        class="button-secondary button-reset detail-reset"
        type="button"
        :disabled="resetDisabled"
        @click="$emit('reset')"
      >
        環境をリセット
      </button>
      <span v-if="!resetDisabled">押すと確認画面が出ます</span>
    </div>
    <p v-if="deploying" role="status">再展開を要求しています</p>
    <p v-if="streamError" role="alert">更新の接続を確認しています</p>
    <p v-if="!deployments.length">再展開履歴はありません。</p>
    <!-- Each field starts on a column line; the slashes are read aloud
         but not shown. -->
    <ul v-else class="deployment-list">
      <li v-for="d in deployments" :key="d.revision">
        <span class="numeric">#{{ d.revision }}</span
        ><span>{{ ` ${deploymentStatusLabels[d.status]}` }}</span
        ><span
          ><span class="visually-hidden"> / 要求 </span
          ><time class="numeric" :datetime="d.requestedAt">{{
            timeFormat.format(new Date(d.requestedAt))
          }}</time></span
        ><span v-if="rule.penaltyThreshold !== null"
          ><span class="visually-hidden"> /</span> 減点
          <span class="numeric">{{ d.penalty }}</span></span
        >
      </li>
    </ul>
  </section>
</template>

<style scoped>
.deployment-limit {
  display: flex;
  align-items: baseline;
  gap: 8px;
  margin: 16px 0;
  line-height: var(--leading-body);
}
/* The digits' face must not make the line taller. */
.deployment-limit .numeric,
.deployment-list .numeric {
  line-height: 0;
}
.deployment-limit > span {
  line-height: var(--leading-caption);
  color: var(--muted);
  font-size: var(--type-caption);
}
.deployment-notice {
  margin: 16px 0;
}
/* The list usually arrives right after the tab is shown again. Keep the lines
   of the estimate, and explain its absence only when the wait is noticeable. */
.deployment-notice.is-held {
  min-height: calc(2 * var(--leading-body));
  animation: deployment-notice-held 0.5s step-end;
}
@keyframes deployment-notice-held {
  from {
    opacity: 0;
  }
}
.deployment-reset {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 16px;
}
.deployment-reset > span {
  font-size: var(--type-caption);
  line-height: var(--leading-caption);
}
.deployment-list {
  margin: 16px 0 0;
  padding: 0;
  list-style: none;
}
/* Revision, status, request time and penalty each start on a column line of
   the reading column. */
.deployment-list li {
  display: grid;
  grid-template-columns: repeat(2, var(--col)) var(--span-2) minmax(0, 1fr);
  column-gap: var(--grid-gutter);
  min-height: 40px;
  align-items: center;
  border-bottom: var(--table-rule);
}
@media (max-width: 760px) {
  .deployment-list li {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    padding: 8px 0 calc(8px - 1px);
  }
}
@media (max-width: 480px) {
  .deployment-notice.is-held {
    min-height: calc(3 * var(--leading-body));
  }
}
</style>
