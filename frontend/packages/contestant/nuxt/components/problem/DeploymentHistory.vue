<script setup lang="ts">
import { deploymentStatusLabels, type Deployment } from "~/features/deployment";

defineProps<{
  deployments: Deployment[];
  /** Redeploys without a penalty; null when no number decides it. */
  penaltyThreshold: number | null;
  /** A redeploy request is being sent. */
  deploying: boolean;
  /** The deployment event stream is reconnecting. */
  streamError: boolean;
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
</script>
<template>
  <section class="content-section deployment-section">
    <h2>再展開</h2>
    <p v-if="penaltyThreshold !== null" class="deployment-limit">
      <span>減点なしの上限: </span
      ><b
        ><span class="numeric">{{ penaltyThreshold }}</span
        >回</b
      >
    </p>
    <!-- Kept in the reading column, away from the answer submit button; the
         dialog still asks before anything is reset. -->
    <button
      class="button-secondary button-reset detail-reset"
      type="button"
      :disabled="resetDisabled"
      @click="$emit('reset')"
    >
      環境をリセット
    </button>
    <p v-if="deploying" role="status">再展開を要求しています</p>
    <p v-if="streamError" role="alert">更新の接続を確認しています</p>
    <p v-if="!deployments.length">再展開履歴はありません。</p>
    <!-- Each field starts on a column line; the slashes are read aloud
         but not shown. -->
    <ul v-else class="deployment-list">
      <li v-for="d in deployments" :key="d.revision">
        <span
          ><span class="numeric">#{{ d.revision }}</span></span
        ><span>{{ ` ${deploymentStatusLabels[d.status]}` }}</span
        ><span
          ><span class="visually-hidden"> / 要求日時 </span
          ><time class="numeric" :datetime="d.requestedAt">{{
            timeFormat.format(new Date(d.requestedAt))
          }}</time></span
        ><span v-if="penaltyThreshold !== null"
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
.detail-reset {
  margin-top: 16px;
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
</style>
