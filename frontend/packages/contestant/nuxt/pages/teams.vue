<script setup lang="ts">
// The page moved; links and bookmarks to the old address keep working.
definePageMeta({
  redirect: (to) => ({ path: "/guide/teams", query: to.query, hash: to.hash }),
});
</script>
<template>
  <div />
</template>
