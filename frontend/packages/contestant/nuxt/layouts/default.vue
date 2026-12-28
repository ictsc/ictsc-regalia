<script setup lang="ts">
import { onStreamRefused, STREAM_REFUSED_MESSAGE } from "@ictsc/api";
import { teamStyle } from "@ictsc/ui/colors";
const { viewer } = useSession();
useAnswerStream();
const streamRefused = ref(false);
let stopWatchingStreams: (() => void) | undefined;
onMounted(() => {
  stopWatchingStreams = onStreamRefused((refused) => {
    streamRefused.value = refused;
  });
});
onUnmounted(() => stopWatchingStreams?.());
</script>
<template>
  <div
    class="site-frame"
    :style="
      teamStyle(viewer?.state === 'CONTESTANT' ? viewer.team.color : undefined)
    "
  >
    <CompetitionHeader v-if="viewer?.state === 'CONTESTANT'" />
    <header v-else class="admin-header signed-out-header">
      <NuxtLink class="brand" to="/" aria-label="ICTSC 2026 REGALIA ホーム">
        <BrandLogo />
      </NuxtLink>
      <ThemeToggle />
    </header>
    <p v-if="streamRefused" role="status" class="state-message error-message">
      {{ STREAM_REFUSED_MESSAGE }}
    </p>
    <slot />
    <footer class="site-footer">
      <span>競技システム REGALIA</span><span>ICTSC 2026</span>
    </footer>
  </div>
</template>
<style scoped>
/* On a short page the footer ends at the bottom of the window; it is not
   stuck there, so a long page pushes it down. */
.site-frame {
  display: flex;
  flex-direction: column;
  min-height: 100dvh;
}
/* Auto margins would shrink a flex item to its content. */
.site-frame > :deep(main),
.site-footer {
  width: 100%;
}
.site-footer {
  flex: none;
  margin-top: auto;
}
/* The logo and the theme button share the 48px bar on phones too. */
.signed-out-header {
  flex-wrap: nowrap;
  height: var(--header-height);
  min-height: 0;
  padding-block: 0;
}
.signed-out-header .theme-toggle {
  padding-block: 3px;
}
</style>
