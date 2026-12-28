<script setup lang="ts">
import RankingView from "~/components/ranking/RankingView.vue";
import { api } from "@ictsc/api";
import { fetchRanking } from "~/features/ranking";
import { fetchSchedule } from "~/features/schedule/feature";
useHead({ title: "順位表" });
const { viewer } = useSession();
const { data, error, pending, refresh } = await useAsyncData(
  "ranking",
  async () => {
    const [snapshot, schedule] = await Promise.all([
      fetchRanking(api),
      fetchSchedule(api),
    ]);
    return { snapshot, schedule: schedule?.entries };
  },
);
</script>
<template>
  <main>
    <RankingView
      :snapshot="data?.snapshot"
      :schedule="data?.schedule"
      :own-team-code="
        viewer?.state === 'CONTESTANT' ? viewer.team.code : undefined
      "
      :pending="pending"
      :error="error"
      @retry="refresh"
    />
  </main>
</template>
