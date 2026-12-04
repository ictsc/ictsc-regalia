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
    :style="
      teamStyle(viewer?.state === 'CONTESTANT' ? viewer.team.color : undefined)
    "
  >
    <CompetitionHeader v-if="viewer?.state === 'CONTESTANT'" />
    <header v-else class="admin-header">
      <NuxtLink class="brand" to="/" aria-label="ICTSC 2026 REGALIA ホーム">
        <AsciiLogo />
      </NuxtLink>
      <ThemeToggle />
    </header>
    <p v-if="streamRefused" role="status" class="state-message error-message">
      {{ STREAM_REFUSED_MESSAGE }}
    </p>
    <slot />
    <footer class="site-footer">
      <span>ICTSC 2026 / REGALIA</span><span>競技システム</span>
    </footer>
  </div>
</template>
