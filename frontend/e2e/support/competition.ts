import type { Page } from "@playwright/test";
import { fulfillJson, installEventSourceMock } from "./http";
const scoreGains = (gains: [string, number][]) =>
  gains.map(([at, points]) => ({ at: `2026-09-${at}:00+09:00`, points }));

export async function installCompetitionApi(
  page: Page,
  options: {
    nextSubmittableAt?: Record<string, string>;
    /** Secondary qualifier mode before the final reveal. */
    resultsHidden?: boolean;
    /** Replaces the problem text of the given problems. */
    problemBodies?: Record<string, string>;
    /** 問題コードごとに題名とカテゴリを差し替える。 */
    labels?: Record<string, { title: string; category: string }>;
    /** Problems whose answers accept log attachments. */
    allowAttachments?: string[];
    /** Deployments per problem, newest first. */
    deployments?: Record<string, unknown[]>;
    /** Redeploy rules other than two free redeploys. */
    redeployRules?: Record<
      string,
      { redeployable: boolean; penalty_threshold: number | null }
    >;
    /** Answers per problem, newest first; a null score is still being graded. */
    answers?: Record<
      string,
      { number: number; submittedAt: string; score: number | null }[]
    >;
    /** Logs attached to every answer. */
    answerAttachments?: { name: string; size: number; content: string }[];
  } = {},
) {
  await page.clock.setFixedTime(new Date("2026-09-02T12:00:00+09:00"));
  await installEventSourceMock(page);
  const state = {
    name: "alice",
    color: "#0083C3",
    teamName: "KERNEL PANIC",
    impersonatedBy: null as string | null,
    submissions: [] as string[],
  };
  const definitions = [
    ["A01", "DNSの名前解決ができない", "ネットワーク", 300, "day1", 300],
    ["A02", "Webサーバーに接続できない", "サーバー", 150, "both", 80],
    ["A03", "BGP経路が広報されない", "ネットワーク", 350, "day1", 0],
    ["A04", "無線LANに接続できない", "無線", 200, "day2", null],
    ["A05", "ログが保存されていない", "サーバー", 200, "both", 200],
    ["A06", "監視通知が届かない", "その他", 100, "day1", null],
    ["B01", "IPv6で外部へ通信できない", "ネットワーク", 250, "day1", 130],
    ["B02", "コンテナが起動を繰り返す", "サーバー", 300, "day2", 300],
    ["B03", "AP間でローミングできない", "無線", 250, "both", null],
    ["B04", "VPNトンネルが確立しない", "ネットワーク", 200, "day2", 70],
    ["B05", "時刻同期がずれている", "その他", 150, "both", 150],
  ] as const;
  const sections = [
    {
      slug: "day1",
      beginning: "2026-09-01T00:00:00+09:00",
      ending: "2026-09-02T00:00:00+09:00",
    },
    {
      slug: "day2",
      beginning: "2026-09-02T00:00:00+09:00",
      ending: "2026-09-02T14:13:48+09:00",
    },
    {
      slug: "both",
      beginning: "2026-09-01T00:00:00+09:00",
      ending: "2026-09-02T14:13:48+09:00",
    },
  ];
  const problems = definitions.map(
    ([code, title, category, max_score, section_slug, score]) => ({
      code,
      title: options.labels?.[code!]?.title ?? title,
      category: options.labels?.[code!]?.category ?? category,
      max_score,
      section_slug,
      answer_max_length: 3000,
      allow_attachments: options.allowAttachments?.includes(code) ?? false,
      type: "NORMAL",
      body:
        options.problemBodies?.[code] ??
        (code === "B02"
          ? "## 状況\n\n監視対象のコンテナ`api-gateway`が起動して数秒後に終了し、再起動を繰り返しています。利用者からは管理画面へ断続的に接続できないという報告があり、障害発生後からリクエストの一部がタイムアウトしています。\n\n## 調査内容\n\nホストにはSSH接続できます。Docker Composeで構成されたサービスで、アプリケーションの設定ファイルと直近のログを確認できます。原因を特定し、サービスが安定して稼働するように必要な設定を修正してください。既存のデータを削除したり、構成全体を作り直したりする必要はありません。\n\n## 確認事項\n\n修正後はコンテナの状態とログを確認し、再起動が発生しないことを確認してください。管理画面へのHTTPアクセスが正常に応答することも確認したうえで、原因、実施した変更、復旧確認の結果を回答欄に記載してください。"
          : "## 状況\n\n指定されたサービスに接続できません。原因を特定し、必要な設定を修正してください。\n\n## 環境\n\n| ホスト | アドレス |\n| --- | --- |\n| router-a | 10.20.1.1 |\n\n```bash\nip route show\n```"),
      score:
        score === null || options.resultsHidden
          ? null
          : { marked_score: score, penalty: 0, score, max_score },
      deployment: options.redeployRules?.[code] ?? {
        redeployable: true,
        penalty_threshold: 2,
      },
      next_submittable_at: options.nextSubmittableAt?.[code] ?? null,
      submission_status: {
        is_submittable: section_slug !== "day1",
        submittable_from: "2026-09-01T00:00:00+09:00",
        submittable_until:
          section_slug === "day1"
            ? "2026-09-02T00:00:00+09:00"
            : "2026-09-02T14:13:48+09:00",
      },
    }),
  );
  await page.route("**/api/v1/**", async (route) => {
    const path = new URL(route.request().url()).pathname;
    if (path === "/api/v1/viewer")
      return fulfillJson(route, {
        viewer: {
          state: "CONTESTANT",
          profile: {
            name: state.name,
            display_name: state.name,
            self_introduction: "",
          },
          team: {
            code: 12,
            name: state.teamName,
            organization: "ICTSC University",
            member_limit: 4,
            color: state.color,
          },
          impersonated_by: state.impersonatedBy,
        },
      });
    if (path === "/api/v1/contestant/problems")
      return fulfillJson(route, { problems });
    if (path === "/api/v1/contestant/sections")
      return fulfillJson(route, { sections });
    if (path === "/api/v1/contestant/schedule")
      return fulfillJson(route, {
        sections,
        competition_mode: options.resultsHidden
          ? "SECONDARY_QUALIFIER"
          : "STANDARD",
      });
    if (path === "/api/v1/contestant/teams")
      return fulfillJson(route, {
        teams: [
          {
            team: {
              code: 12,
              name: "KERNEL PANIC",
              organization: "ICTSC",
              member_limit: 5,
              color: "#0083C3",
            },
            members: ["alice", "bob", "carol", "dave", "erin"].map((name) => ({
              name,
              display_name: `${name} 花子`,
              self_introduction: name === "bob" ? "" : "ネットワーク担当です。",
            })),
          },
          {
            team: {
              code: 13,
              name: "ROUTE",
              organization: "ICTSC",
              member_limit: 5,
              color: "#0083C3",
            },
            members: [
              { name: "frank", display_name: "Frank", self_introduction: "" },
            ],
          },
        ],
      });
    if (path === "/api/v1/contestant/rule")
      return fulfillJson(route, {
        rule: {
          markdown:
            "## 競技の進め方\n\n回答は何度でも提出できます。\n\n- 他のチームの環境へ接続しない\n\n| 種類 | 配点 |\n| --- | --- |\n| 記述式 | 100 |",
        },
      });
    if (path === "/api/v1/contestant/profile")
      return fulfillJson(route, {
        profile: {
          name: state.name,
          display_name: "Alice",
          self_introduction: "ネットワーク担当です。",
        },
      });
    if (path === "/api/v1/contestant/ranking" && options.resultsHidden)
      return fulfillJson(route, {
        ranking: [],
        frozen: false,
        frozen_at: null,
        hidden: true,
      });
    if (path === "/api/v1/contestant/ranking")
      return fulfillJson(route, {
        ranking: [
          {
            rank: 1,
            team_code: 2,
            team_name: "NETWORK LAB",
            organization: "ICTSC",
            score: 2130,
            last_effective_submission_at: null,
            score_gains: scoreGains([
              ["01T02:30", 300],
              ["01T07:00", 350],
              ["01T12:10", 200],
              ["01T17:40", 330],
              ["01T22:00", 250],
              ["02T03:20", 300],
              ["02T08:30", 200],
              ["02T11:20", 200],
            ]),
          },
          {
            rank: 11,
            team_code: 11,
            team_name: "PACKET",
            organization: "ICTSC",
            score: 1290,
            last_effective_submission_at: null,
            score_gains: scoreGains([
              ["01T05:00", 300],
              ["01T13:00", 250],
              ["01T14:30", 240],
              ["02T02:00", 300],
              ["02T09:00", 200],
            ]),
          },
          {
            rank: 12,
            team_code: 12,
            team_name: "KERNEL PANIC",
            organization: "ICTSC",
            score: 1230,
            last_effective_submission_at: null,
            score_gains: scoreGains([
              ["01T04:00", 80],
              ["01T11:30", 300],
              ["01T19:00", 300],
              ["02T06:00", 200],
              ["02T08:00", 350],
            ]),
          },
          {
            rank: 13,
            team_code: 13,
            team_name: "ROUTE",
            organization: "ICTSC",
            score: 1180,
            last_effective_submission_at: null,
            score_gains: scoreGains([
              ["01T09:00", 350],
              ["01T23:00", 300],
              ["02T04:30", 330],
              ["02T07:00", 200],
            ]),
          },
        ],
        frozen: false,
        frozen_at: null,
        hidden: false,
      });
    if (path === "/api/v1/contestant/announcements")
      return fulfillJson(route, {
        announcements: [
          {
            slug: "start",
            title: "競技を開始しました",
            markdown: "問題一覧から問題を確認し、回答を提出してください。",
            effective_from: "2026-09-01T12:00:00+09:00",
          },
        ],
      });
    const answer = path.match(
      /^\/api\/v1\/contestant\/problems\/[^/]+\/answers\/(\d+)$/,
    );
    if (path.endsWith("/attachments"))
      return fulfillJson(route, {
        attachments: options.answerAttachments ?? [],
      });
    if (answer)
      return fulfillJson(route, {
        answer: {
          body: { type: "DESCRIPTIVE", body: `提出${answer[1]}の本文` },
          attachments: (options.answerAttachments ?? []).map(
            ({ name, size }) => ({ name, size }),
          ),
        },
      });
    const match = path.match(
      /^\/api\/v1\/contestant\/problems\/([^/]+)(?:\/(answers|deployments))?$/,
    );
    if (match) {
      const problem = problems.find((p) => p.code === match[1]);
      if (match[2] === "deployments")
        return fulfillJson(route, {
          deployments: options.deployments?.[match[1]!] ?? [],
        });
      if (match[2] === "answers") {
        if (route.request().method() === "POST") {
          state.submissions.push(route.request().postDataJSON().body);
          return fulfillJson(route, { answer: { number: 1 } }, 201);
        }
        const answers = options.answers?.[match[1]!] ?? [];
        return fulfillJson(route, {
          answers: answers.map((answer) => ({
            number: answer.number,
            type: "DESCRIPTIVE",
            submitted_at: answer.submittedAt,
            content_commit: "a".repeat(40),
            score:
              answer.score === null
                ? null
                : {
                    marked_score: answer.score,
                    penalty: 0,
                    score: answer.score,
                    max_score: problem?.max_score ?? 0,
                  },
          })),
          last_submitted_at: answers[0]?.submittedAt ?? null,
          submit_interval_seconds: 1200,
        });
      }
      return fulfillJson(route, { problem });
    }
    return fulfillJson(
      route,
      { title: "Not found", status: 404, detail: path },
      404,
    );
  });
  return state;
}
