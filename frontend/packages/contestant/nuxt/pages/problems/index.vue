<script setup lang="ts">
import { api } from "@ictsc/api";
import ProblemListView, {
  type ProblemListItem,
} from "~/components/problem/ProblemListView.vue";
import { fetchActivity } from "~/features/activity";
import { problemStatus } from "~/features/problem/status";
useHead({ title: "問題一覧" });
const { data, pending, error, refresh } = await useCompetition();
const { data: activity } = await useAsyncData("activity", () =>
  fetchActivity(api),
);
const now = useClock();
const problemCooldown = useProblemCooldown();
const resultsHidden = computed(() => data.value?.ranking.hidden ?? false);
const items = computed<ProblemListItem[]>(() =>
  (data.value?.problems ?? []).map((problem) => {
    // Newest first.
    const latest = activity.value?.find((a) => a.problemCode === problem.code);
    const submitted = !!latest;
    return {
      problem,
      status: problemStatus(
        problem,
        submitted,
        submitted && latest.score === undefined,
        resultsHidden.value,
      ),
      cooldownMinutes: problemCooldown.remainingMinutes(
        problem.nextSubmittableAt,
        now.value,
        latest?.submittedAt,
      ),
    };
  }),
);
</script>
<template>
  <main>
    <ProblemListView
      :items="items"
      :results-hidden="resultsHidden"
      :pending="pending && !data"
      :error="error"
      @retry="refresh"
    />
  </main>
</template>
