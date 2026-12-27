<script setup lang="ts">
import { api, ApiError } from "@ictsc/api";
import { fetchProblem } from "~/features/problem";
import { fetchAnswer, fetchAnswers, submitAnswer } from "~/features/answer";
import {
  fetchDeployments,
  deploy,
  subscribeDeployments,
  mapDeployment,
} from "~/features/deployment";
import { draftKey } from "~/features/draft";
import { fetchActivity } from "~/features/activity";
import { redeployNotice } from "~/features/problem/redeploy";
import { remainingCooldownSeconds } from "~/features/problem/cooldown";
import type { AttachmentFile } from "@ictsc/ui/attachments";
import AnswerForm from "~/components/problem/AnswerForm.vue";
import {
  loadAnswerHeight,
  loadAnswerWidth,
  saveAnswerHeight,
  saveAnswerWidth,
} from "~/features/problem/answer-width";
import AnswerHistory from "~/components/problem/AnswerHistory.vue";
import DeploymentHistory from "~/components/problem/DeploymentHistory.vue";
import ProblemHero from "~/components/problem/ProblemHero.vue";
import ProblemRail, {
  type ProblemRailItem,
} from "~/components/problem/ProblemRail.vue";
import ResetDialog from "~/components/problem/ResetDialog.vue";
// 過去の回答(?answer=)を開いても、書きかけの回答と添付を残すため作り直さない。
definePageMeta({ key: (route) => String(route.params.code) });
const route = useRoute();
const code = String(route.params.code);
const selectedAnswerNumber = computed(() => {
  const number = Number(route.query.answer);
  return Number.isSafeInteger(number) && number > 0 ? number : null;
});
const { viewer } = useSession();
const { data: competition } = await useCompetition();
const { data: activity } = await useAsyncData("activity", () =>
  fetchActivity(api),
);
// 回答履歴と再展開一覧は、全体の取得のほかに SSE や回答だけの取得でも
// 更新される。全体の取得中にそれらが新しくなったら、古い取得結果で
// 巻き戻さないよう、その時点の値を残す。
let answersRequest = 0;
let latestAnswers: Awaited<ReturnType<typeof fetchAnswers>> | undefined;
let deploymentsVersion = 0;
let latestDeployments: Awaited<ReturnType<typeof fetchDeployments>> = [];
const { data, error, pending, refresh } = await useAsyncData(
  `problem:${code}`,
  async () => {
    const request = ++answersRequest;
    const version = deploymentsVersion;
    const [problem, answers, deployments] = await Promise.all([
      fetchProblem(api, code),
      fetchAnswers(api, code),
      fetchDeployments(api, code),
    ]);
    return {
      problem,
      answers:
        request !== answersRequest && latestAnswers ? latestAnswers : answers,
      deployments:
        version !== deploymentsVersion ? latestDeployments : deployments,
    };
  },
  { deep: true },
);
const {
  data: fetchedAnswer,
  error: selectedAnswerError,
  refresh: refreshSelectedAnswer,
} = useAsyncData(
  () => `problem:${code}:answer:${selectedAnswerNumber.value ?? "none"}`,
  async () => {
    const number = selectedAnswerNumber.value;
    return number == null
      ? null
      : { number, ...(await fetchAnswer(api, code, number)) };
  },
);
// 番号を変えると、取得が終わるまで前の回答が data に残る。
const selectedAnswer = computed(() =>
  fetchedAnswer.value?.number === selectedAnswerNumber.value
    ? fetchedAnswer.value
    : null,
);
useHead({
  title: computed(() =>
    data.value ? `${code} ${data.value.problem.title}` : code,
  ),
  bodyAttrs: { class: "detail-page" },
});
const contentGrid = ref<HTMLElement | null>(null);
const answerWidth = ref<number>();
const answerHeight = ref<number>();
onMounted(() => {
  try {
    answerWidth.value = loadAnswerWidth(localStorage);
    answerHeight.value = loadAnswerHeight(localStorage);
  } catch {
    /* The default sizes work without storage. */
  }
});
watch(answerWidth, (width) => {
  try {
    saveAnswerWidth(localStorage, width);
  } catch {
    /* The width just is not remembered. */
  }
});
watch(answerHeight, (height) => {
  try {
    saveAnswerHeight(localStorage, height);
  } catch {
    /* The height just is not remembered. */
  }
});
const {
  body,
  savedAt,
  error: saveError,
  others: otherDrafts,
  choose: chooseDraft,
} = useDraft(
  viewer.value?.state === "CONTESTANT"
    ? draftKey(viewer.value.profile.name, viewer.value.team.code, code)
    : null,
);
const attachments = ref<AttachmentFile[]>([]),
  actionError = ref<unknown>(),
  sending = ref(false),
  deploying = ref(false),
  submitted = ref(false),
  resetOpen = ref(false);
const now = useClock(false),
  retryAt = ref(0);
const displayNow = useClock();
const problemCooldown = useProblemCooldown();
const nextSubmittableAt = computed(() => {
  const metadata = data.value?.answers.metadata;
  const intervalEnd = metadata?.lastSubmittedAt
    ? Date.parse(metadata.lastSubmittedAt) +
      metadata.submitIntervalSeconds * 1000
    : 0;
  return Math.max(intervalEnd, retryAt.value) || undefined;
});
const cooldown = computed(() =>
  remainingCooldownSeconds(nextSubmittableAt.value, now.value),
);
const displayCooldown = computed(() =>
  problemCooldown.remainingSeconds(
    nextSubmittableAt.value,
    displayNow.value,
    data.value?.answers.metadata?.lastSubmittedAt,
  ),
);
const cooldownMinutes = computed(() => Math.ceil(displayCooldown.value / 60));
const resultsHidden = computed(
  () => competition.value?.ranking.hidden ?? false,
);
const railItems = computed<ProblemRailItem[]>(() =>
  (competition.value?.problems ?? []).map((problem) => {
    const latest = activity.value?.find(
      (answer) => answer.problemCode === problem.code,
    );
    return {
      problem,
      cooldownMinutes:
        problem.code === code
          ? cooldownMinutes.value
          : problemCooldown.remainingMinutes(
              problem.nextSubmittableAt,
              displayNow.value,
              latest?.submittedAt,
            ),
      pending: !resultsHidden.value && !!latest && latest.score == null,
      submitted: resultsHidden.value && !!latest,
    };
  }),
);
const open = computed(() => {
  const s = data.value?.problem.submissionStatus;
  return (
    !!s?.isSubmittable &&
    (!s.submittableUntil || now.value < Date.parse(s.submittableUntil))
  );
});
async function submit(answerBody: string) {
  sending.value = true;
  actionError.value = undefined;
  submitted.value = false;
  try {
    await submitAnswer(api, code, answerBody, attachments.value);
    attachments.value = [];
    submitted.value = true;
    // 提出で変わるのは回答履歴だけ。全体を取り直すと、その間に SSE で
    // 届いた再展開の状態を古いレスポンスで上書きしてしまう。
    // 提出自体は成功しているので、取り直しの失敗はエラー表示にしない。
    await refreshAnswers().catch((e) =>
      console.error("回答履歴の更新に失敗", e),
    );
    await refreshNuxtData(["competition", "activity"]);
  } catch (e) {
    actionError.value = e;
    if (e instanceof ApiError && e.status === 429)
      retryAt.value = now.value + (e.retryAfterSeconds ?? 0) * 1000;
  } finally {
    sending.value = false;
  }
}
const streamError = ref(false);
// 購読していない間の再展開は届かない。つなぎ直しても、一覧が届くまで戻さない。
const deploymentsStale = ref(false);
useVisibleStream((resumed) => {
  if (resumed) deploymentsStale.value = true;
  return subscribeDeployments(
    code,
    (message) => {
      if (!data.value) return;
      streamError.value = false;
      if (message.type === "snapshot") deploymentsStale.value = false;
      deploymentsVersion++;
      latestDeployments = data.value.deployments =
        message.type === "snapshot"
          ? message.deployments.map(mapDeployment)
          : [
              mapDeployment(message.deployment),
              ...data.value.deployments.filter(
                (d) => d.revision !== message.deployment.revision,
              ),
            ];
    },
    () => {
      streamError.value = true;
      deploymentsStale.value = true;
    },
  );
});
// チームメイトの提出や採点で、この問題の回答履歴だけを更新する。
// 選択中の回答の本文と添付は提出後に変わらないので取り直さない。
async function refreshAnswers() {
  const request = ++answersRequest;
  const answers = await fetchAnswers(api, code);
  if (request !== answersRequest) return;
  latestAnswers = answers;
  if (data.value) data.value.answers = answers;
}
onAnswerChange((problemCode) => {
  if (problemCode === undefined || problemCode === code)
    refreshAnswers().catch((e) => console.error("回答履歴の更新に失敗", e));
});
// 問題文と回答は後から描画されて位置が動くので、描画のたびに合わせる。
function scrollToSelectedAnswer() {
  document.getElementById("selected-answer")?.scrollIntoView();
}
async function redeploy() {
  resetOpen.value = false;
  deploying.value = true;
  actionError.value = undefined;
  try {
    const deployment = await deploy(api, code);
    deploymentsVersion++;
    if (data.value)
      latestDeployments = data.value.deployments = [
        data.value.deployments.find(
          (d) => d.revision === deployment.revision && d.status !== "QUEUED",
        ) ?? deployment,
        ...data.value.deployments.filter(
          (d) => d.revision !== deployment.revision,
        ),
      ];
  } catch (e) {
    actionError.value = e;
  } finally {
    deploying.value = false;
  }
}
const deploymentBusy = computed(
  () =>
    deploying.value ||
    data.value?.deployments.some((d) =>
      ["QUEUED", "DEPLOYING"].includes(d.status),
    ),
);
// 問題名の下に、展開中と、この画面を開いている間に終わった再展開を出す。
const watchedRevision = ref<number>();
watch(
  () => data.value?.deployments[0],
  (latest) => {
    if (latest && ["QUEUED", "DEPLOYING"].includes(latest.status))
      watchedRevision.value = latest.revision;
  },
  { immediate: true },
);
const deploymentStatus = computed(() => {
  const latest = data.value?.deployments[0];
  return latest?.revision === watchedRevision.value
    ? latest?.status
    : undefined;
});
const score = computed(
  () => competition.value?.problems.find((p) => p.code === code)?.score,
);
</script>
<template>
  <main>
    <RequestState :pending="pending && !data" :error="error" @retry="refresh"
      ><template v-if="data"
        ><div class="detail-layout">
          <ProblemRail :items="railItems" :current-code="code" />
          <article class="problem-content">
            <ProblemHero
              :code="code"
              :title="data.problem.title"
              :category="data.problem.category"
              :score="score"
              :max-score="data.problem.maxScore"
              :cooldown-minutes="cooldownMinutes"
              :open="open"
              :deployment-status="deploymentStatus"
            />
            <div
              ref="contentGrid"
              class="content-grid"
              :style="
                answerWidth ? { '--answer-width': `${answerWidth}px` } : {}
              "
            >
              <section class="reading-section">
                <div class="reading-copy">
                  <MarkdownContent
                    :source="data.problem.body"
                    diagrams
                    @rendered="scrollToSelectedAnswer"
                  />
                </div>
              </section>
              <AnswerForm
                v-model:body="body"
                v-model:attachments="attachments"
                v-model:width="answerWidth"
                v-model:height="answerHeight"
                :container="contentGrid"
                :open="open"
                :sending="sending"
                :submitted="submitted"
                :cooldown-seconds="cooldown"
                :saved-at="savedAt"
                :save-error="saveError"
                :other-drafts="otherDrafts"
                :action-error="actionError"
                :max-length="data.problem.answerMaxLength"
                :allow-attachments="data.problem.allowAttachments"
                @submit="submit"
                @choose-draft="chooseDraft"
              />
              <DeploymentHistory
                :deployments="data.deployments"
                :rule="data.problem.redeployRule"
                :deploying="deploying"
                :stream-error="streamError"
                :list-stale="deploymentsStale"
                :reset-disabled="
                  !data.problem.redeployRule.redeployable || !!deploymentBusy
                "
                @reset="resetOpen = true"
              />
              <AnswerHistory
                :problem-code="code"
                :answers="data.answers.answers"
                :results-hidden="resultsHidden"
                :selected-answer-number="selectedAnswerNumber"
                :selected-answer="selectedAnswer"
                :selected-answer-error="selectedAnswerError"
                @retry="refreshSelectedAnswer"
                @rendered="scrollToSelectedAnswer"
              />
            </div>
          </article></div></template
    ></RequestState>
    <ResetDialog
      v-if="data"
      v-model:open="resetOpen"
      :notice="
        redeployNotice(
          data.problem.redeployRule,
          deploymentsStale ? null : data.deployments.length,
        )
      "
      @confirm="redeploy"
    />
  </main>
</template>
