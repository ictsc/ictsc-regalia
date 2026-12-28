<script setup lang="ts">
/** What the organizers tell the teams: one place, three pages. */
const pages = [
  { to: "/guide", label: "スケジュール" },
  { to: "/guide/rule", label: "ルール" },
  { to: "/guide/teams", label: "チーム" },
];
</script>
<template>
  <main>
    <nav class="guide-switch" aria-label="大会案内">
      <NuxtLink v-for="page in pages" :key="page.to" :to="page.to">{{
        page.label
      }}</NuxtLink>
    </nav>
    <NuxtPage />
  </main>
</template>
<style scoped>
/* The switch takes the 48px under the top bar; the page's title keeps its own
   space below it. */
.guide-switch {
  display: flex;
  align-items: center;
  gap: 24px;
  height: 48px;
  font-size: var(--type-body);
  font-weight: 600;
}
.guide-switch a {
  line-height: var(--leading-body);
}
.guide-switch a:hover {
  text-decoration: underline;
  text-underline-offset: 4px;
}
.guide-switch a[aria-current="page"] {
  font-weight: 700;
  text-decoration: underline;
  text-decoration-thickness: 2px;
  text-underline-offset: 4px;
}
</style>
