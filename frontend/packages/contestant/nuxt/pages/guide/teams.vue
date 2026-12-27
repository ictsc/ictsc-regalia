<script setup lang="ts">
import TeamDirectoryView from "~/components/team/TeamDirectoryView.vue";
import { api } from "@ictsc/api";
import { fetchTeams } from "~/features/teams";
useHead({ title: "チーム" });
const { data, error, pending, refresh } = await useAsyncData("teams", () =>
  fetchTeams(api),
);
</script>
<template>
  <div class="workspace">
    <TeamDirectoryView
      :teams="data ?? undefined"
      :pending="pending"
      :error="error"
      @retry="refresh"
    />
  </div>
</template>
<style scoped>
/* The workspace's own space above the title is the switch's here. */
.workspace {
  padding-top: 0;
}
</style>
