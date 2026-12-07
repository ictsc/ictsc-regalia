<script setup lang="ts">
import type { components } from "@ictsc/api";
import AdminFacts from "~/components/layout/AdminFacts.vue";
import AdminPanel from "~/components/layout/AdminPanel.vue";

type ContestPhase = components["schemas"]["ContestPhase"];

defineProps<{
  contestPhase: components["schemas"]["DevContestPhase"];
  busy: boolean;
}>();
defineEmits<{ setPhase: [phase: ContestPhase]; reset: [] }>();

const phases: { phase: ContestPhase; label: string; description: string }[] = [
  {
    phase: "BEFORE",
    label: "競技前",
    description: "最初のセクションが10分後に始まる",
  },
  {
    phase: "DURING",
    label: "競技中",
    description: "最初のセクションが10分前に始まった",
  },
  {
    phase: "AFTER",
    label: "競技後",
    description: "最後のセクションが10分前に終わった",
  },
];
const labelOf = (phase: ContestPhase) =>
  phases.find((p) => p.phase === phase)?.label ?? phase;
const format = (value: string) => new Date(value).toLocaleString("ja-JP");
</script>
<template>
  <AdminPanel title="開発用: 競技状態の切り替え">
    <p>
      開発モードかつ二次予選モードでのみ表示されます。セクションの数・長さ・間隔は保ったまま、現在時刻を基準に全体を前後へずらします。
      ずらした量はコンテンツ更新（新しい commit
      の取得）のあとも保たれます。終わったら「schedule.yaml
      の日時に戻す」を押してください。
    </p>
    <AdminFacts
      :items="[
        { label: '現在の状態', value: labelOf(contestPhase.phase) },
        {
          label: '日時',
          value: contestPhase.shifted
            ? 'schedule.yaml からずらしています'
            : 'schedule.yaml のとおり',
        },
        ...contestPhase.sections.map((section) => ({
          label: section.slug,
          value: `${format(section.beginning)} 〜 ${format(section.ending)}`,
        })),
      ]"
    />
    <div class="actions">
      <button
        v-for="option in phases"
        :key="option.phase"
        type="button"
        :class="
          option.phase === contestPhase.phase
            ? 'button-primary'
            : 'button-secondary'
        "
        :disabled="busy"
        :title="option.description"
        @click="$emit('setPhase', option.phase)"
      >
        {{ option.label }}にする
      </button>
      <button
        type="button"
        class="button-secondary"
        :disabled="busy || !contestPhase.shifted"
        @click="$emit('reset')"
      >
        schedule.yaml の日時に戻す
      </button>
    </div>
  </AdminPanel>
</template>
