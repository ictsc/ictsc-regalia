import { expect, test, type Request } from "@playwright/test";
import {
  deferred,
  emitSse,
  fulfillJson,
  installEventSourceMock,
} from "./support/http";
import { installCompetitionApi } from "./support/competition";

const commit = "a".repeat(40);
const requestedAt = "2026-09-01T12:00:00+09:00";

const queuedDeployment = {
  revision: 1,
  status: "QUEUED",
  requested_at: requestedAt,
  penalty: 0,
  allowed_request_count: 1,
  content_commit: commit,
};

const completedDeployment = {
  ...queuedDeployment,
  status: "COMPLETED",
};

test("トップバーではチーム名とログアウトを隠し、プロフィールへ案内する", async ({
  page,
}) => {
  const state = await installCompetitionApi(page);
  state.teamName = "千葉工大で、何を始めるつもりなのか。";
  state.impersonatedBy = "ぽいど";
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/problems");

  const header = page.locator(".competition-header");
  const account = header.locator(".header-account");
  await expect(account).toBeVisible();
  expect(
    await account.evaluate(
      (element) => element.scrollWidth <= element.clientWidth,
    ),
  ).toBe(true);
  await expect(account).not.toContainText(
    "千葉工大で、何を始めるつもりなのか。",
  );
  await expect(
    account.getByRole("link", { name: "プロフィール" }),
  ).toBeVisible();
  await expect(
    account.getByRole("button", { name: /ログアウト|代理操作を終了/ }),
  ).toHaveCount(0);
  await expect(header.locator(".mobile-menu summary")).toBeHidden();

  await page.setViewportSize({ width: 1360, height: 900 });
  await expect(account).toBeVisible();
  await expect(
    account.getByRole("link", { name: "プロフィール" }),
  ).toBeHidden();
  await expect(header.locator(".mobile-menu summary")).toBeVisible();
  expect(
    await header.evaluate(
      (element) => element.scrollWidth <= element.clientWidth,
    ),
  ).toBe(true);

  await page.setViewportSize({ width: 1024, height: 768 });
  expect(
    await header.evaluate(
      (element) => element.scrollWidth <= element.clientWidth,
    ),
  ).toBe(true);
  await header.locator(".mobile-menu summary").click();
  await expect(header.locator(".mobile-menu nav")).toBeVisible();
  await expect(
    header
      .locator(".mobile-menu")
      .getByText("千葉工大で、何を始めるつもりなのか。", { exact: true }),
  ).toBeVisible();
  await expect(
    header.locator(".mobile-menu").getByRole("link", { name: "プロフィール" }),
  ).toBeVisible();
  await expect(
    header
      .locator(".mobile-menu")
      .getByRole("button", { name: /ログアウト|代理操作を終了/ }),
  ).toHaveCount(0);
  await page.goto("/profile");
  await expect(page.getByRole("button", { name: "ログアウト" })).toBeVisible();
  await expect(page.getByText(/代理操作|代理ログイン/)).toHaveCount(0);
});

function requestBody(request: Request): unknown {
  const raw = request.postData();
  return raw == null ? null : JSON.parse(raw);
}

test("ヘッダーの残り時間は開催期間から計算する", async ({ page }) => {
  await installCompetitionApi(page);
  await page.route("**/runtime-config.js", (route) =>
    route.fulfill({
      contentType: "application/javascript",
      body: "window.__ICTSC_RUNTIME_CONFIG__={demoMode:false};",
    }),
  );
  await page.goto("/problems");
  const clock = page.locator(".competition-clock");
  await expect(clock.locator("span")).toHaveText("本日の残り時間");
  await expect(clock.locator("time")).toHaveText("02:13:48");
  await page.clock.setFixedTime(new Date("2026-09-02T13:00:00+09:00"));
  await expect(clock.locator("time")).toHaveText("01:13:48");
  await page.reload();
  await expect(clock.locator("time")).toHaveText("01:13:48");
});

test("問題一覧と問題ナビゲーションは見出し・得点・問題名をコンパクトに表示する", async ({
  page,
}, testInfo) => {
  await installCompetitionApi(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/problems");
  const listRow = page.locator("a.problem-row").first();
  await expect(listRow.locator(".problem-title")).toBeVisible();
  expect(
    await listRow
      .locator(".problem-title")
      .evaluate((element) => getComputedStyle(element).textDecorationLine),
  ).toBe("none");
  await listRow.hover();
  expect(
    await listRow
      .locator(".problem-title-text")
      .evaluate((element) => getComputedStyle(element).textDecorationLine),
  ).toBe("underline");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);

  await page.goto("/problems/B02");
  const rail = page.getByRole("navigation", { name: "問題ナビゲーション" });
  await expect(rail.getByRole("link", { name: "問題一覧" })).toBeVisible();
  const stage = rail.getByRole("heading", { name: "ステージ: 2日目" });
  await expect(stage).toBeVisible();
  await expect(stage.locator(".rail-stage-label")).toHaveText("2日目");
  const problemLink = rail.locator('a[href="/problems/B02"]');
  await expect(problemLink.locator(".rail-title")).toHaveText(
    "コンテナが起動を繰り返す",
  );
  await expect(problemLink.locator(".rail-score")).toContainText("300");
  expect(
    await problemLink
      .locator("b")
      .first()
      .evaluate((element) => getComputedStyle(element).textDecorationLine),
  ).toBe("none");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  await expect
    .poll(async () =>
      rail.evaluate((container) => {
        const active = container.querySelector('[aria-current="page"]');
        if (!active) return false;
        const railBounds = container.getBoundingClientRect();
        const activeBounds = active.getBoundingClientRect();
        return (
          activeBounds.left >= railBounds.left &&
          activeBounds.right <= railBounds.right
        );
      }),
    )
    .toBe(true);
  await page.screenshot({
    path: testInfo.outputPath("problem-rail-mobile.png"),
  });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.screenshot({
    path: testInfo.outputPath("problem-rail-desktop.png"),
  });
});

test("viewerから問題を開き、再展開のQUEUED表示をSSEで完了へ更新する", async ({
  page,
}) => {
  const postStarted = deferred();
  const allowPostResponse = deferred();
  const deploymentRequests: unknown[] = [];
  let deploymentListRequests = 0;
  let answerGets = 0;

  await installEventSourceMock(page);
  await page.route("**/api/v1/**", async (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname;

    if (path === "/api/v1/contestant/problems/A01/answers") answerGets += 1;
    if (
      path === "/api/v1/contestant/problems/A01/deployments" &&
      request.method() === "GET"
    ) {
      deploymentListRequests += 1;
      return fulfillJson(route, { deployments: [] });
    }

    if (
      path === "/api/v1/contestant/problems/A01/deployments" &&
      request.method() === "POST"
    ) {
      deploymentRequests.push(requestBody(request));
      postStarted.resolve();
      await allowPostResponse.promise;
      return fulfillJson(route, { deployment: queuedDeployment }, 201);
    }

    const responses: Record<string, unknown> = {
      "/api/v1/viewer": {
        viewer: {
          state: "CONTESTANT",
          profile: {
            name: "alice",
            display_name: "Alice",
            self_introduction: "E2E contestant",
          },
          team: {
            code: 12,
            name: "E2E Team",
            organization: "ICTSC University",
            member_limit: 4,
          },
          impersonated_by: null,
        },
      },
      "/api/v1/contestant/schedule": {
        sections: [
          {
            slug: "day1",
            beginning: "2026-01-01T00:00:00+09:00",
            ending: "2027-01-01T00:00:00+09:00",
          },
        ],
      },
      "/api/v1/contestant/announcements": { announcements: [] },
      "/api/v1/contestant/problems/A01": {
        problem: {
          code: "A01",
          title: "Reliable DNS",
          max_score: 100,
          category: "Network",
          section_slug: "day1",
          answer_max_length: 3000,
          allow_attachments: false,
          type: "NORMAL",
          body: "# Restore service\n\nKeep DNS available.",
          score: null,
          deployment: {
            redeployable: true,
            penalty_threshold: 2,
          },
          submission_status: {
            is_submittable: true,
            submittable_from: "2026-01-01T00:00:00+09:00",
            submittable_until: "2027-01-01T00:00:00+09:00",
          },
        },
      },
      "/api/v1/contestant/problems/A01/answers": {
        answers: [
          {
            number: 1,
            type: "DESCRIPTIVE",
            submitted_at: requestedAt,
            score: null,
            content_commit: commit,
          },
        ],
        submit_interval_seconds: 1200,
        last_submitted_at: null,
      },
    };
    const response = responses[path];
    if (response != null) return fulfillJson(route, response);
    return fulfillJson(
      route,
      {
        type: "about:blank",
        title: "Unexpected E2E request",
        status: 404,
        detail: `${request.method()} ${path}`,
        code: "not_found",
      },
      404,
    );
  });

  await page.goto("/problems/A01");
  await expect(page).toHaveTitle("A01 Reliable DNS / ICTSC REGALIA", {
    timeout: 20000,
  });
  await expect(
    page.getByRole("heading", { name: "A01:Reliable DNS." }),
  ).toBeVisible();
  await expect(page.getByText("Keep DNS available.")).toBeVisible();
  const redeployButton = page.getByRole("button", { name: "環境をリセット" });
  await redeployButton.click();
  const resetDialog = page.getByRole("dialog", {
    name: "環境をリセットしますか？",
  });
  await expect(resetDialog).toBeVisible();
  await expect(resetDialog).toHaveClass(/confirmation-dialog/);
  await expect(resetDialog).toContainText("操作の確認");
  await resetDialog.getByRole("button", { name: "キャンセル" }).click();
  expect(deploymentRequests).toEqual([]);
  await redeployButton.click();
  await page.keyboard.press("Escape");
  await expect(resetDialog).not.toBeVisible();
  expect(deploymentRequests).toEqual([]);
  await redeployButton.click();
  await resetDialog.getByRole("button", { name: "環境をリセットする" }).click();

  await postStarted.promise;
  await expect(page.getByText("QUEUED — 再展開を要求中")).toBeVisible();
  await expect(redeployButton).toBeDisabled();
  expect(deploymentRequests).toEqual([null]);

  allowPostResponse.resolve();
  await expect(redeployButton).toBeDisabled();

  await emitSse(
    page,
    "/api/v1/contestant/problems/A01/deployments/stream",
    "deployment",
    { deployment: completedDeployment },
  );
  await expect(page.getByText(/#1 COMPLETED/)).toBeVisible();
  await expect(redeployButton).toBeEnabled();
  expect(deploymentListRequests).toBe(1);

  // 回答の変更では回答だけを取り直し、SSE で得た再展開の状態を保つ。
  // 同じ問題への変更が続いても、まとめて 1 回だけ取り直す。
  const answerGetsBefore = answerGets;
  for (const answerNumber of [1, 1, 2])
    await emitSse(page, "/api/v1/contestant/answers/stream", "answer", {
      problem_code: "A01",
      answer_number: answerNumber,
    });
  await expect.poll(() => answerGets).toBeGreaterThan(answerGetsBefore);
  await page.waitForTimeout(600);
  expect(answerGets).toBe(answerGetsBefore + 1);
  await expect(page.getByText(/#1 COMPLETED/)).toBeVisible();
  await expect(redeployButton).toBeEnabled();
  expect(deploymentListRequests).toBe(1);
});

test("ANONYMOUSとDISCORD_AUTHENTICATEDをsignin/signupへ誘導する", async ({
  page,
}) => {
  let viewer: unknown = { state: "ANONYMOUS" };
  await page.route("**/api/v1/**", async (route) => {
    const path = new URL(route.request().url()).pathname;
    if (path === "/api/v1/viewer") return fulfillJson(route, { viewer });
    if (path === "/api/v1/contestant/schedule") {
      return fulfillJson(route, { sections: [] });
    }
    return fulfillJson(
      route,
      {
        type: "about:blank",
        title: "not found",
        status: 404,
        detail: path,
        code: "not_found",
      },
      404,
    );
  });

  await page.goto("/signin/");
  await expect(
    page.getByRole("link", { name: /Discordでログイン/ }),
  ).toBeVisible();
  await expect(page.getByText(/代理ログイン|運営/)).toHaveCount(0);
  await page.goto("/signin/impersonation");
  await expect(page).toHaveURL(/\/signin\/?$/);

  viewer = {
    state: "DISCORD_AUTHENTICATED",
    discord: {
      id: "123456789012345678",
      username: "pre-user",
      display_name: "Pre User",
    },
  };
  await page.goto("/signup");
  await expect(page.getByRole("heading", { name: "参加登録" })).toBeVisible();
  await expect(page.getByLabel("競技者名")).toHaveValue("pre-user");
});

test("profile更新と凍結rankingを表示する", async ({ page }) => {
  let profile = {
    name: "alice",
    display_name: "Alice",
    self_introduction: "before",
  };
  await page.route("**/api/v1/**", async (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname;
    if (path === "/api/v1/viewer") {
      return fulfillJson(route, {
        viewer: {
          state: "CONTESTANT",
          profile,
          team: {
            code: 12,
            name: "E2E Team",
            organization: "ICTSC University",
            member_limit: 4,
          },
          impersonated_by: null,
        },
      });
    }
    if (path === "/api/v1/contestant/schedule") {
      return fulfillJson(route, { sections: [] });
    }
    if (path === "/api/v1/contestant/profile" && request.method() === "GET") {
      return fulfillJson(route, { profile });
    }
    if (path === "/api/v1/contestant/profile" && request.method() === "PATCH") {
      profile = { ...profile, ...(requestBody(request) as object) };
      return fulfillJson(route, { profile });
    }
    if (path === "/api/v1/contestant/ranking") {
      return fulfillJson(route, {
        ranking: [
          {
            rank: 1,
            team_code: 12,
            team_name: "E2E Team",
            organization: "ICTSC University",
            score: 350,
            last_effective_submission_at: requestedAt,
          },
        ],
        frozen: true,
        frozen_at: requestedAt,
        hidden: false,
      });
    }
    return fulfillJson(
      route,
      {
        type: "about:blank",
        title: "not found",
        status: 404,
        detail: path,
        code: "not_found",
      },
      404,
    );
  });

  await page.goto("/profile");
  await expect(page.getByRole("button", { name: "ログアウト" })).toBeVisible();
  await page.getByLabel("表示名").fill("Alice Updated");
  await page.getByLabel("自己紹介").fill("after");
  await page.getByRole("button", { name: "更新する" }).click();
  await expect(page.getByText("プロフィールを更新しました")).toBeVisible();

  await page.goto("/ranking");
  await expect(page.getByText(/順位表は凍結中です/)).toBeVisible();
  await expect(
    page.locator(".ranking-team").getByText("E2E Team", { exact: true }),
  ).toBeVisible();
});

test("回答429のRetry-Afterをcountdownへ反映する", async ({ page }) => {
  await page.clock.setFixedTime(new Date("2026-09-02T12:00:00+09:00"));
  await page.route("**/api/v1/**", async (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname;
    if (path === "/api/v1/viewer") {
      return fulfillJson(route, {
        viewer: {
          state: "CONTESTANT",
          profile: {
            name: "alice",
            display_name: "Alice",
            self_introduction: "",
          },
          team: {
            code: 12,
            name: "E2E Team",
            organization: "ICTSC University",
            member_limit: 4,
          },
          impersonated_by: null,
        },
      });
    }
    if (path === "/api/v1/contestant/schedule") {
      return fulfillJson(route, {
        sections: [
          {
            slug: "day1",
            beginning: "2026-01-01T00:00:00+09:00",
            ending: "2027-01-01T00:00:00+09:00",
          },
        ],
      });
    }
    if (path === "/api/v1/contestant/announcements") {
      return fulfillJson(route, { announcements: [] });
    }
    if (path === "/api/v1/contestant/problems/A01") {
      return fulfillJson(route, {
        problem: {
          code: "A01",
          title: "Reliable DNS",
          max_score: 100,
          category: "Network",
          section_slug: "day1",
          answer_max_length: 3000,
          allow_attachments: false,
          type: "DESCRIPTIVE",
          body: "# Restore service",
          score: null,
          deployment: {
            redeployable: true,
            penalty_threshold: 2,
          },
          submission_status: {
            is_submittable: true,
            submittable_from: "2026-01-01T00:00:00+09:00",
            submittable_until: "2027-01-01T00:00:00+09:00",
          },
        },
      });
    }
    if (
      path === "/api/v1/contestant/problems/A01/answers" &&
      request.method() === "GET"
    ) {
      return fulfillJson(route, {
        answers: [],
        submit_interval_seconds: 1200,
        last_submitted_at: null,
      });
    }
    if (
      path === "/api/v1/contestant/problems/A01/answers" &&
      request.method() === "POST"
    ) {
      return route.fulfill({
        status: 429,
        headers: {
          "Content-Type": "application/problem+json",
          "Retry-After": "2",
        },
        body: JSON.stringify({
          type: "about:blank",
          title: "Too many answers",
          status: 429,
          detail: "次の回答まで待ってください",
          code: "answer_rate_limited",
        }),
      });
    }
    if (path === "/api/v1/contestant/problems/A01/deployments") {
      return fulfillJson(route, { deployments: [] });
    }
    return fulfillJson(
      route,
      {
        type: "about:blank",
        title: "not found",
        status: 404,
        detail: path,
        code: "not_found",
      },
      404,
    );
  });

  await page.goto("/problems/A01");
  await page.getByLabel("回答", { exact: true }).fill("設定を修正しました");
  await page.getByRole("button", { name: /^回答を提出(?:\s*↗)?$/ }).click();
  await page
    .getByRole("dialog")
    .getByRole("button", { name: "提出する" })
    .click();
  await expect(
    page.getByRole("status").filter({ hasText: /再回答可能まで/ }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: /^回答を提出(?:\s*↗)?$/ }),
  ).toBeDisabled();
  await page.clock.setFixedTime(new Date("2026-09-02T12:00:03+09:00"));
  await expect(
    page.getByRole("button", { name: /^回答を提出(?:\s*↗)?$/ }),
  ).toBeEnabled();
});

test("Nuxtの問題一覧、下書き復元、利用者分離とモバイル表示", async ({
  page,
}, testInfo) => {
  test.setTimeout(90_000);
  const { installCompetitionApi } = await import("./support/competition");
  const state = await installCompetitionApi(page);
  await page.goto("/problems");
  await expect(page.locator(".problem-row:not(.problem-heading)")).toHaveCount(
    11,
  );
  await expect(page.locator(".problem-score").first()).not.toContainText(
    "採点中",
  );
  await page
    .locator(".problem-heading")
    .first()
    .locator("summary")
    .nth(2)
    .click();
  await page.getByRole("checkbox", { name: "ネットワーク" }).first().check();
  await expect(page.locator(".problem-row:not(.problem-heading)")).toHaveCount(
    4,
  );
  await page.getByRole("checkbox", { name: "サーバー" }).first().check();
  await expect(page.locator(".problem-row:not(.problem-heading)")).toHaveCount(
    7,
  );
  await page.getByRole("button", { name: "絞り込みを解除" }).click();
  await expect(page.locator(".problem-row:not(.problem-heading)")).toHaveCount(
    11,
  );
  await page.screenshot({
    path: testInfo.outputPath("problems-desktop.png"),
    fullPage: true,
  });
  await page.goto("/problems/A04");
  await page
    .getByLabel("回答", { exact: true })
    .fill("原因: 設定の不整合\n復旧確認済み");
  const savedIcon = page.getByRole("button", {
    name: /このブラウザに保存済み \d{1,2}:\d{2}:\d{2}/,
  });
  const savedTooltip = page.getByRole("tooltip");
  await expect(savedIcon).toBeVisible();
  await expect(savedTooltip).toBeHidden();
  await savedIcon.hover();
  await expect(savedTooltip).toContainText("このブラウザに保存済み");
  const savedTime = await savedTooltip.locator("time").innerText();
  expect(savedTime).toMatch(/^\d{1,2}:\d{2}:\d{2}$/);
  await savedIcon.focus();
  await page.mouse.move(0, 0);
  await expect(savedTooltip).toBeVisible();
  await page.reload();
  await expect(page.getByLabel("回答", { exact: true })).toHaveValue(
    "原因: 設定の不整合\n復旧確認済み",
  );
  await expect(savedIcon).toBeVisible();
  await expect(savedIcon).toHaveAttribute(
    "aria-label",
    `このブラウザに保存済み ${savedTime}`,
  );
  await page.getByRole("button", { name: /^回答を提出(?:\s*↗)?$/ }).click();
  const confirmation = page.getByRole("dialog", {
    name: "この内容で提出しますか？",
  });
  await expect(confirmation).toContainText("原因: 設定の不整合");
  await expect(confirmation).toContainText("16 / 3,000 文字");
  await confirmation.getByRole("button", { name: "提出する" }).click();
  await expect(
    page.getByText("回答を提出しました", { exact: true }),
  ).toBeVisible();
  expect(state.submissions).toEqual(["原因: 設定の不整合\n復旧確認済み"]);
  await page.screenshot({
    path: testInfo.outputPath("problem-desktop.png"),
    fullPage: true,
  });
  state.name = "bob";
  await page.reload();
  await expect(page.getByLabel("回答", { exact: true })).toHaveValue("");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.screenshot({
    path: testInfo.outputPath("problem-mobile.png"),
    fullPage: true,
  });
  expect(
    await page.evaluate(() => document.documentElement.scrollWidth),
  ).toBeLessThanOrEqual(390);
  await page.goto("/problems/A01");
  await expect(
    page.getByRole("button", { name: /^回答を提出(?:\s*↗)?$/ }),
  ).toBeDisabled();
  await page.goto("/ranking");
  await expect(page.locator(".ranking-row.is-team")).toContainText(
    "KERNEL PANIC",
  );
  await page.goto("/announces");
  await expect(
    page.getByRole("heading", { name: "競技を開始しました" }),
  ).toBeVisible();
  await page.screenshot({
    path: testInfo.outputPath("notices-mobile.png"),
    fullPage: true,
  });
});

test("問題ナビゲーションのプレビューは採点状態を表示する", async ({ page }) => {
  await installCompetitionApi(page);
  await page.route("**/api/v1/contestant/problems/A02/answers", (route) =>
    fulfillJson(route, {
      answers: [
        {
          number: 2,
          type: "DESCRIPTIVE",
          submitted_at: requestedAt,
          score: null,
          content_commit: commit,
        },
      ],
      submit_interval_seconds: 1200,
      last_submitted_at: requestedAt,
    }),
  );
  await page.goto("/problems/A04");
  const rail = page.getByRole("navigation", { name: "問題ナビゲーション" });
  for (const [problem, status] of [
    ["A01", "採点済み"],
    ["A02", "最新の提出を採点中"],
    ["A04", "未回答"],
  ]) {
    const link = rail.locator(`a[href="/problems/${problem}"]`);
    await link.hover();
    await expect(link.locator(".problem-preview .preview-status")).toHaveText(
      status,
    );
    await expect(link.locator(".problem-preview")).toBeVisible();
  }
});

test("問題一覧は採点中の問題に採点中と表示する", async ({ page }) => {
  await installCompetitionApi(page);
  await page.route("**/api/v1/contestant/problems/A02/answers", (route) =>
    fulfillJson(route, {
      answers: [
        {
          number: 2,
          type: "DESCRIPTIVE",
          submitted_at: requestedAt,
          score: null,
          content_commit: commit,
        },
      ],
      submit_interval_seconds: 1200,
      last_submitted_at: requestedAt,
    }),
  );
  await page.goto("/problems");
  const row = (code: string) =>
    page.locator(`a.problem-row[href="/problems/${code}"]`);
  await expect(row("A02").locator(".problem-pending")).toHaveText("採点中");
  await expect(row("A04").locator(".problem-pending")).toHaveCount(0);
});

test("二次予選モードでは最終公開まで採点結果と順位を表示しない", async ({
  page,
}) => {
  await installCompetitionApi(page, { resultsHidden: true });
  await page.route("**/api/v1/contestant/problems/A02/answers", (route) =>
    fulfillJson(route, {
      answers: [
        {
          number: 2,
          type: "DESCRIPTIVE",
          submitted_at: requestedAt,
          score: null,
          content_commit: commit,
        },
      ],
      submit_interval_seconds: 1200,
      last_submitted_at: requestedAt,
    }),
  );
  await page.goto("/problems");
  const row = (code: string) =>
    page.locator(`a.problem-row[href="/problems/${code}"]`);
  await expect(row("A02").locator(".problem-pending")).toHaveText("提出済み");
  await expect(page.getByText("採点中")).toHaveCount(0);
  await expect(page.locator(".header-ranking")).toHaveCount(0);
  await page.goto("/ranking");
  await expect(
    page.getByText("順位は最終結果の公開後に表示されます"),
  ).toBeVisible();
  await expect(page.locator(".ranking-table")).toHaveCount(0);
});

test("二次予選モードではチームメイトの提出をSSEで再読み込みなしに反映する", async ({
  page,
}) => {
  await installCompetitionApi(page, { resultsHidden: true });
  const answers: Record<string, unknown[]> = { A02: [], A04: [] };
  const submitted = (number: number) => ({
    number,
    type: "DESCRIPTIVE",
    submitted_at: requestedAt,
    score: null,
    content_commit: commit,
  });
  await page.route(
    /\/api\/v1\/contestant\/problems\/(A02|A04)\/answers$/,
    (route) => {
      const code = new URL(route.request().url()).pathname.split("/")[5];
      const list = answers[code] ?? [];
      return fulfillJson(route, {
        answers: list,
        submit_interval_seconds: 1200,
        last_submitted_at: list.length ? requestedAt : null,
      });
    },
  );
  await page.goto("/problems");
  const row = (code: string) =>
    page.locator(`a.problem-row[href="/problems/${code}"]`);
  await expect(row("A02")).toBeVisible();
  await expect(row("A02").locator(".problem-pending")).toHaveCount(0);
  await expect(row("A04").locator(".problem-pending")).toHaveCount(0);

  // 初期取得の後、購読が始まる前の提出は ready をきっかけに取り直す。
  answers.A02 = [submitted(1)];
  await emitSse(page, "/api/v1/contestant/answers/stream", "ready", {});
  await expect(row("A02").locator(".problem-pending")).toHaveText("提出済み");

  answers.A04 = [submitted(1)];
  await emitSse(page, "/api/v1/contestant/answers/stream", "answer", {
    problem_code: "A04",
    answer_number: 1,
  });
  await expect(row("A04").locator(".problem-pending")).toHaveText("提出済み");
  await expect(page.getByText("読み込み中…")).toHaveCount(0);
});

test("再提出待ちの間は採点中ではなく待ち時間を表示する", async ({ page }) => {
  await installCompetitionApi(page, {
    nextSubmittableAt: { A02: "2026-09-02T12:10:00+09:00" },
  });
  await page.route("**/api/v1/contestant/problems/A02/answers", (route) =>
    fulfillJson(route, {
      answers: [
        {
          number: 2,
          type: "DESCRIPTIVE",
          submitted_at: "2026-09-02T11:50:00+09:00",
          score: null,
          content_commit: commit,
        },
      ],
      submit_interval_seconds: 1200,
      last_submitted_at: "2026-09-02T11:50:00+09:00",
    }),
  );
  await page.goto("/problems");
  const row = page.locator('a.problem-row[href="/problems/A02"]');
  await expect(row.locator(".problem-cooldown-badge")).toHaveText(
    "再提出まで10分",
  );
  await expect(row.locator(".problem-pending")).toHaveCount(0);
  await expect(
    page.locator('a.problem-row[href="/problems/A04"] .problem-cooldown-badge'),
  ).toHaveCount(0);

  await page.goto("/problems/A04");
  const link = page
    .getByRole("navigation", { name: "問題ナビゲーション" })
    .locator('a[href="/problems/A02"]');
  await expect(link.locator(".rail-cooldown")).toHaveText("あと10分");
  await expect(link.locator(".rail-pending")).toHaveCount(0);
  const plain = page
    .getByRole("navigation", { name: "問題ナビゲーション" })
    .locator('a[href="/problems/B02"]');
  expect((await link.boundingBox())?.height).toBe(
    (await plain.boundingBox())?.height,
  );
});

test.describe("タッチ操作での保存状態", () => {
  test.use({ hasTouch: true, viewport: { width: 390, height: 844 } });

  test("保存アイコンをタップすると時刻を確認できる", async ({ page }) => {
    await installCompetitionApi(page);
    await page.goto("/problems/A04");
    await page.getByLabel("回答", { exact: true }).fill("下書き");
    const savedIcon = page.getByRole("button", {
      name: /このブラウザに保存済み \d{1,2}:\d{2}:\d{2}/,
    });
    const savedTooltip = page.getByRole("tooltip");
    await expect(savedTooltip).toBeHidden();
    await savedIcon.tap();
    await expect(savedTooltip).toBeVisible();
    await expect(savedTooltip.locator("time")).not.toBeEmpty();
    await page.getByLabel("回答", { exact: true }).tap();
    await expect(savedTooltip).toBeHidden();
  });
});

test("下書き保存に失敗した場合は保存済みと表示しない", async ({ page }) => {
  const { installCompetitionApi } = await import("./support/competition");
  await installCompetitionApi(page);
  await page.addInitScript(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException("quota", "QuotaExceededError");
    };
  });
  await page.goto("/problems/A04");
  await page.getByLabel("回答", { exact: true }).fill("消してはいけない回答");
  await expect(page.getByText(/下書きを保存できません/)).toBeVisible();
  await expect(page.getByLabel("回答", { exact: true })).toHaveValue(
    "消してはいけない回答",
  );
  await expect(
    page.getByRole("button", { name: /このブラウザに保存済み/ }),
  ).toHaveCount(0);
});

test("Markdownの見出しはh1からh4の順に小さくなり、ページの見出し指定を受けない", async ({
  page,
}) => {
  const headings =
    "# 見出し1\n\n## 見出し2\n\n### 見出し3\n\n#### 見出し4\n\n本文";
  await installCompetitionApi(page, { problemBodies: { A04: headings } });
  await page.route("**/api/v1/contestant/announcements", (route) =>
    fulfillJson(route, {
      announcements: [
        {
          slug: "start",
          title: "競技を開始しました",
          markdown: headings,
          effective_from: "2026-09-01T12:00:00+09:00",
        },
      ],
    }),
  );
  const fontSizes = (scope: string) =>
    page.evaluate((scope) => {
      const root = document.querySelector(scope);
      if (!root) throw new Error(`${scope} is missing`);
      return ["h1", "h2", "h3", "h4"].map((tag) => {
        const heading = root.querySelector(tag);
        if (!heading) throw new Error(`${scope} ${tag} is missing`);
        return parseFloat(getComputedStyle(heading).fontSize);
      });
    }, scope);
  const expectDescending = (sizes: number[]) => {
    for (let i = 1; i < sizes.length; i += 1)
      expect(sizes[i]).toBeLessThan(sizes[i - 1]!);
  };

  await page.goto("/problems/A04");
  const problemText = page.locator(".reading-copy .markdown");
  await expect(problemText.locator("h4")).toHaveText("見出し4");
  const problemSizes = await fontSizes(".reading-copy .markdown");
  expectDescending(problemSizes);
  // The text runs at 16px, so no heading may fall below it.
  expect(problemSizes[3]).toBeGreaterThanOrEqual(16);
  // The page's own section heading keeps its style.
  await expect(page.getByRole("heading", { name: "回答" })).toHaveCSS(
    "font-size",
    "18px",
  );

  await page
    .getByLabel("回答", { exact: true })
    .fill("## 原因\n\n### 詳細\n\n設定の不整合");
  await page.getByRole("button", { name: /^回答を提出(?:\s*↗)?$/ }).click();
  const confirmation = page.getByRole("dialog", {
    name: "この内容で提出しますか？",
  });
  await expect(confirmation.locator(".markdown h3")).toHaveText("詳細");
  const [previewH2, previewH3] = await confirmation
    .locator(".markdown")
    .evaluate((root) =>
      ["h2", "h3"].map((tag) =>
        parseFloat(getComputedStyle(root.querySelector(tag)!).fontSize),
      ),
    );
  expect(previewH3).toBeLessThan(previewH2!);

  await page.goto("/announces");
  const notice = page.locator(".notice-entry .markdown");
  await expect(notice.locator("h4")).toHaveText("見出し4");
  expectDescending(await fontSizes(".notice-entry .markdown"));
  await expect(
    page.getByRole("heading", { name: "競技を開始しました" }),
  ).toHaveCSS("font-size", "15px");
});
