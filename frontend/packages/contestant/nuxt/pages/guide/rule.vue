<script setup lang="ts">
import { api } from "@ictsc/api";
import { fetchRule } from "~/features/rule";
useHead({ title: "ルール" });
const { data, error, pending, refresh } = await useAsyncData("rule", () =>
  fetchRule(api),
);
</script>
<template>
  <div class="workspace">
    <h1 class="page-title">ルール</h1>
    <RequestState :error="error" :pending="pending" @retry="refresh"
      ><MarkdownContent v-if="data" :source="data.markdown"
    /></RequestState>
  </div>
</template>
<style scoped>
/* The workspace's own space above the title is the switch's here. */
.workspace {
  padding-top: 0;
}
</style>
