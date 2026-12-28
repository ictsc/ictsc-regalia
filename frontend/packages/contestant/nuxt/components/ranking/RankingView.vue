<script setup lang="ts">
import { computed } from "vue";
import RequestState from "@ictsc/ui/components/RequestState.vue";
import type { ScheduleEntry } from "~/features/models";
import type { RankingSnapshot } from "~/features/ranking";
import { rankingWaves } from "~/features/ranking-wave";
import RankingWave from "./RankingWave.vue";

const props = defineProps<{
  snapshot?: RankingSnapshot;
  /** The contest's sections, along which the waves run. */
  schedule?: ScheduleEntry[];
  /** The viewer's team, highlighted in the table. */
  ownTeamCode?: number;
  pending?: boolean;
  error?: unknown;
}>();
defineEmits<{ retry: [] }>();

const chart = computed(() =>
  rankingWaves(props.snapshot?.ranking ?? [], props.schedule ?? []),
);
const time = (at: string) =>
  new Date(at).toLocaleTimeString("ja-JP", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Tokyo",
  });
</script>
<template>
  <header class="linked-page-heading">
    <h1 class="page-title">順位表</h1>
    <p v-if="snapshot && !snapshot.hidden" class="ranking-note">
      <span v-if="snapshot.frozenAt"
        >{{
          time(snapshot.frozenAt)
        }}で凍結中。以降の得点は結果発表で入ります</span
      ><span v-else-if="snapshot.fetchedAt"
        >{{ time(snapshot.fetchedAt) }} 時点</span
      ><span v-if="chart.waves.size">波は、点が取れた時間</span>
    </p>
  </header>
  <RequestState :error="error" :pending="pending" @retry="$emit('retry')"
    ><p v-if="snapshot?.hidden" class="state-message">
      採点は競技終了後に行います。順位は最終結果の公開後に表示されます。
    </p>
    <template v-else
      ><section class="ranking-table">
        <div class="ranking-row ranking-heading">
          <span>順位</span><span>チーム</span><span>所属</span
          ><span class="ranking-wave"
            ><span class="visually-hidden">点が取れた時間</span
            ><span
              v-for="tick in chart.ticks"
              :key="tick.label"
              class="ranking-wave-tick"
              :class="{ 'is-minor': tick.minor }"
              :style="{ left: `${tick.position * 100}%` }"
              aria-hidden="true"
              >{{ tick.label }}</span
            ></span
          ><span>得点</span>
        </div>
        <div
          v-for="r in snapshot?.ranking"
          :key="r.teamCode"
          class="ranking-row"
          :class="{
            'is-team': r.teamCode === ownTeamCode,
          }"
          :aria-current="r.teamCode === ownTeamCode ? 'true' : undefined"
        >
          <span class="ranking-position">{{ r.rank }}</span
          ><span class="ranking-team"
            ><strong>{{ r.teamName }}</strong
            ><span v-if="r.teamCode === ownTeamCode" class="ranking-own-marker"
              >自チーム</span
            ></span
          ><span class="ranking-organization">{{ r.organization }}</span
          ><span class="ranking-wave" aria-hidden="true"
            ><RankingWave
              v-if="chart.waves.has(r.teamCode)"
              :wave="chart.waves.get(r.teamCode)!" /></span
          ><span class="ranking-score">{{ r.score.toLocaleString() }}</span>
        </div>
      </section>
      <p v-if="!snapshot?.ranking.length" class="state-message">
        順位はまだありません。
      </p></template
    ></RequestState
  >
</template>
