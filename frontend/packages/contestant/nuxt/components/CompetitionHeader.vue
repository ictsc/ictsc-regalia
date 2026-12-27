<script setup lang="ts">
import CompetitionHeaderView from "~/components/header/CompetitionHeaderView.vue";
import { headerRankingItems } from "~/features/ranking";
import { useReadAnnouncements } from "~/features/announce-read-status";
import { contestClock } from "~/features/schedule/clock";
import {
  previewRanking,
  type RankingPreviewState,
} from "~/features/ranking-preview";

const { data, refresh } = await useCompetition();
const { viewer } = useSession();
const route = useRoute();
const now = useClock();
const demoMode = useDemoMode();
const boundary = computed(
  () =>
    data.value?.schedule?.entries
      .flatMap((s) => [Date.parse(s.startAt), Date.parse(s.endAt)])
      .filter((t) => t > now.value)
      .sort((a, b) => a - b)[0],
);
let nextBoundary: number | undefined;
watch(now, (value) => {
  if (nextBoundary != null && value >= nextBoundary) {
    nextBoundary = undefined;
    void refresh();
  } else if (nextBoundary == null) nextBoundary = boundary.value;
});
const detail = computed(() => /^\/problems\/.+/.test(route.path));
const { getUnreadNotices } = useReadAnnouncements();
const unreadSlugs = computed(() =>
  getUnreadNotices(data.value?.notices ?? []).map((notice) => notice.slug),
);
const { state: push, enable: enablePush, disable: disablePush } = useWebPush();
const { signOut } = useSession();
const signingOut = ref(false);
const signOutError = ref("");
async function logout() {
  signingOut.value = true;
  signOutError.value = "";
  try {
    await signOut();
  } catch (e) {
    signOutError.value = e instanceof Error ? e.message : String(e);
  } finally {
    signingOut.value = false;
  }
}
const own = computed(() =>
  data.value?.ranking.ranking.find(
    (r) =>
      viewer.value?.state === "CONTESTANT" &&
      r.teamCode === viewer.value.team.code,
  ),
);
// Demo mode only: the state picked from the ranking's context menu. It
// lasts while the page stays open, across pages.
const rankingPreview = useState<RankingPreviewState>(
  "header-ranking-preview",
  () => "actual",
);
const preview = computed(() =>
  previewRanking(
    data.value?.ranking.ranking ?? [],
    own.value?.teamCode,
    demoMode.value ? rankingPreview.value : "actual",
  ),
);
const rankingItems = computed(() =>
  headerRankingItems(preview.value.ranking, preview.value.ownTeamCode),
);
const maxScore = computed(
  () => data.value?.problems.reduce((sum, p) => sum + p.maxScore, 0) ?? 0,
);
const clock = computed(() => {
  // Keep the demo presentation independent of the schedule and page-load time.
  if (demoMode.value)
    return {
      name: "デモモード",
      text: "2:00",
      seconds: "00",
      lastCall: false,
      finalMinute: false,
    };

  return contestClock(data.value?.schedule?.entries ?? [], now.value);
});
</script>
<template>
  <CompetitionHeaderView
    :compact="detail"
    :ranking-items="rankingItems"
    :ranking-hidden="
      preview.hidden ||
      (rankingPreview === 'actual' &&
        ((data?.ranking.hidden ?? false) ||
          (data?.schedule?.secondaryQualifier ?? false)))
    "
    :own-team-code="preview.ownTeamCode"
    :max-score="maxScore"
    :clock="clock"
    :demo-mode="demoMode"
    :notices="data?.notices ?? []"
    :unread-slugs="unreadSlugs"
    :push="push"
    :signing-out="signingOut"
    :sign-out-error="signOutError"
    :team-name="viewer?.state === 'CONTESTANT' ? viewer.team.name : undefined"
    :route-key="route.fullPath"
    :ranking-menu="demoMode"
    :ranking-preview="rankingPreview"
    @update:ranking-preview="rankingPreview = $event"
    @enable-push="enablePush"
    @disable-push="disablePush"
    @sign-out="logout"
  />
</template>
