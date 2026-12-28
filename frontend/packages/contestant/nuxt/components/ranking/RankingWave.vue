<script setup lang="ts">
import {
  waveHeight,
  waveWidth,
  type RankingWave,
} from "~/features/ranking-wave";

defineProps<{ wave: RankingWave }>();
</script>
<template>
  <svg :viewBox="`0 0 ${waveWidth} ${waveHeight}`" preserveAspectRatio="none">
    <path class="ranking-wave-area" :d="wave.area" />
    <path class="ranking-wave-line" :d="wave.line" />
  </svg>
  <i :style="{ top: `${(wave.endY / waveHeight) * 100}%` }" />
</template>
