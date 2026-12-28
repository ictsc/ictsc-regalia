import {
  expect,
  test,
  type BrowserContext,
  type Page,
  type Request,
} from "@playwright/test";
import {
  deferred,
  emitSse,
  fulfillJson,
  installEventSourceMock,
  openStreams,
  setTabHidden,
} from "./support/http";
import { installCompetitionApi } from "./support/competition";
import { expectEdges, expectOnGrid, expectShownOnGrid } from "./support/grid";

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

test("トップバーのメニューはチーム名を出さず、お知らせと設定は右のアイコンから開く", async ({
  page,
}) => {
  // Loads the page at twelve widths.
  test.setTimeout(90_000);
  const state = await installCompetitionApi(page);
  state.teamName = "千葉工大で、何を始めるつもりなのか。";
  state.impersonatedBy = "ぽいど";
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/problems");

  const header = page.locator(".competition-header");
  const menu = header.locator(".header-menu");
  const notices = header.locator(".header-notices");
  const settings = header.locator(".header-settings");
  const bell = notices.locator("summary");
  const gear = settings.locator("summary");
  await expect(menu.getByRole("link")).toHaveText([
    "問題",
    /^順位表/,
    "大会案内",
  ]);
  await expect(menu).not.toContainText("千葉工大で、何を始めるつもりなのか。");
  await expect(menu).not.toContainText(/通知|プロフィール|ログアウト/);

  await expect(bell).toHaveAccessibleName("お知らせ、未読1件");
  await bell.click();
  const panel = notices.locator(".popover-panel");
  await expect(
    panel.getByRole("link", { name: /競技を開始しました/ }),
  ).toBeVisible();
  await expect(
    panel.getByRole("link", { name: "お知らせをすべて読む" }),
  ).toBeVisible();
  await expect(panel.getByRole("switch")).toContainText("ブラウザの通知");
  const noticesBox = (await panel.boundingBox())!;

  // Opening one closes the other; both open in the same place.
  await gear.click();
  await expect(panel).toBeHidden();
  const settingsPanel = settings.locator(".popover-panel");
  await expect(settingsPanel).toContainText(
    "千葉工大で、何を始めるつもりなのか。",
  );
  const settingsBox = (await settingsPanel.boundingBox())!;
  expect(settingsBox.width).toBe(noticesBox.width);
  expect(settingsBox.x).toBe(noticesBox.x);
  expect(settingsBox.y).toBe(noticesBox.y);
  await settingsPanel.getByRole("button", { name: "暗い" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await settingsPanel.getByRole("button", { name: "自動" }).click();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await page.keyboard.press("Escape");
  await expect(settingsPanel).toBeHidden();
  await expect(gear).toBeFocused();
  await gear.click();
  await page.mouse.click(8, 400);
  await expect(settingsPanel).toBeHidden();
  await gear.click();
  await settingsPanel.getByRole("link", { name: "プロフィール" }).click();
  await expect(page).toHaveURL(/\/profile$/);
  await expect(settingsPanel).toBeHidden();
  await expect(page.getByText(/代理操作|代理ログイン/)).toHaveCount(0);

  // Always in view, at least 40px, and clear of everything else.
  for (const width of [
    1920, 1440, 1361, 1360, 1121, 1001, 1000, 861, 761, 760, 390, 320,
  ]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/problems");
    await page.evaluate(() => document.fonts.ready);
    for (const trigger of [bell, gear]) {
      await expect(trigger).toBeVisible();
      const box = (await trigger.boundingBox())!;
      expect(box.width, `${width}px`).toBeGreaterThanOrEqual(40);
      expect(box.height, `${width}px`).toBeGreaterThanOrEqual(40);
    }
    const hits = await header.evaluate((el) => {
      const tools = el.querySelector(".header-tools")!.getBoundingClientRect();
      return [
        ...el.querySelectorAll(
          ":scope .header-bar > :not(.header-tools) :is(a, button, summary, small, b, em, time, span)",
        ),
      ]
        .filter((other) => other.checkVisibility())
        .filter((other) => {
          const box = other.getBoundingClientRect();
          return (
            box.width > 0 &&
            box.right > tools.left &&
            box.left < tools.right &&
            box.bottom > tools.top &&
            box.top < tools.bottom
          );
        })
        .map((other) => other.textContent!.trim() || other.className);
    });
    expect(hits, `${width}px`).toEqual([]);
    expect((await header.boundingBox())!.height, `${width}px`).toBe(
      width > 1000 ? 48 : 96,
    );
    await gear.click();
    const box = (await settings.locator(".popover-panel").boundingBox())!;
    expect(box.x, `${width}px`).toBeGreaterThanOrEqual(0);
    expect(box.x + box.width, `${width}px`).toBeLessThanOrEqual(width);
    await gear.click();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth - window.innerWidth,
      ),
      `${width}px`,
    ).toBeLessThanOrEqual(0);
  }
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
  const left = clock.locator(".clock-left");
  await expect(clock.locator(".clock-part")).toHaveText("競技");
  await expect(left).toHaveText("2:13");
  await expect(left).toHaveCSS("font-size", "32px");
  await expect(clock.locator(".clock-seconds")).toHaveText("48");
  await expect(clock.locator("summary")).toHaveAccessibleName(
    "競技、残り 2:13:48、〜14:13",
  );

  // In the middle of the bar, in view however far the page is scrolled, and
  // it opens on what comes next.
  const box = (await left.boundingBox())!;
  const middle = await page.evaluate(
    () => document.documentElement.clientWidth / 2,
  );
  expect(Math.abs(box.x + box.width / 2 - middle)).toBeLessThan(24);
  await page.evaluate(() => window.scrollTo(0, 400));
  await expect(left).toBeInViewport();
  await clock.locator("summary").click();
  await expect(clock.locator(".clock-event").first()).toContainText("14:13");
  await clock.getByRole("link", { name: "スケジュールを見る" }).click();
  await expect(page).toHaveURL(/\/guide$/);
  await expect(clock.locator(".popover-panel")).toBeHidden();

  await page.clock.setFixedTime(new Date("2026-09-02T13:00:00+09:00"));
  await expect(left).toHaveText("1:13");
  await page.reload();
  await expect(left).toHaveText("1:13");

  // Under twenty minutes: red, bold and a filled block.
  await expect(left).toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  await page.clock.setFixedTime(new Date("2026-09-02T14:00:00+09:00"));
  await expect(clock).toHaveClass(/is-last-call/);
  await expect(left).toHaveCSS("background-color", "rgb(228, 0, 70)");
  await expect(left).toHaveCSS("font-weight", "700");

  // A phone leaves out the seconds until the last minute.
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(clock.locator(".clock-seconds")).toBeHidden();
  await expect(clock.locator(".clock-until")).toBeHidden();
  await page.clock.setFixedTime(new Date("2026-09-02T14:13:00+09:00"));
  await expect(clock.locator(".clock-seconds")).toBeVisible();
  await expect(clock.locator(".clock-until")).toBeHidden();
  expect(
    (await page.locator(".competition-header").boundingBox())!.height,
  ).toBe(96);
});

test("長い残り時間の表示でも、どの幅でも時計はヘッダーのほかの部品に重ならない", async ({
  page,
}) => {
  test.setTimeout(150_000);
  await installCompetitionApi(page);
  await page.route("**/runtime-config.js", (route) =>
    route.fulfill({
      contentType: "application/javascript",
      body: "window.__ICTSC_RUNTIME_CONFIG__={demoMode:false};",
    }),
  );
  const day = (date: string, from: string, to: string) => ({
    slug: `${date}-${from}`,
    beginning: `${date}T${from}:00+09:00`,
    ending: `${date}T${to}:00+09:00`,
  });
  let sections: ReturnType<typeof day>[] = [];
  await page.route("**/api/v1/contestant/schedule", (route) =>
    fulfillJson(route, { sections, competition_mode: "STANDARD" }),
  );
  // The clock is at 2026-09-02 12:00.
  for (const [state, list] of [
    // Days away, with a date two characters longer than most.
    ["28日", [day("2026-12-31", "12:30", "18:30")]],
    ["日付つき", [day("2026-12-31", "18:30", "23:00")]],
    ["翌日", [day("2026-09-03", "10:00", "18:30")]],
    [
      "開始前",
      [
        day("2026-09-02", "12:30", "15:00"),
        day("2026-09-02", "16:00", "18:30"),
      ],
    ],
    [
      "何日も続く枠",
      [
        {
          slug: "long",
          beginning: "2026-09-01T00:00:00+09:00",
          ending: "2026-09-03T11:59:00+09:00",
        },
      ],
    ],
    ["本日", [day("2026-09-02", "00:00", "23:59")]],
  ] as const) {
    sections = [...list];
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto("/problems");
    await expect(page.locator(".clock-left")).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    for (const width of [
      320, 375, 390, 760, 761, 860, 861, 1000, 1001, 1120, 1121, 1200, 1360,
      1361, 1440, 1920,
    ]) {
      await page.setViewportSize({ width, height: 900 });
      const found = await page.locator(".competition-header").evaluate((el) => {
        const clock = el.querySelector(".competition-clock")!;
        // What the clock draws, not the box its column gives it.
        const drawn = [...clock.querySelectorAll("*")]
          .filter((part) => part.checkVisibility())
          .map((part) => part.getBoundingClientRect())
          .filter((box) => box.width > 0);
        const left = Math.min(...drawn.map((box) => box.left));
        const right = Math.max(...drawn.map((box) => box.right));
        const { bottom } = clock.getBoundingClientRect();
        const hits = [
          ...el.querySelectorAll("a, button, summary, small, b, em"),
        ]
          .filter((other) => !other.closest(".competition-clock"))
          .filter((other) => other.checkVisibility())
          .filter((other) => {
            const box = other.getBoundingClientRect();
            return (
              box.width > 0 &&
              box.right > left &&
              box.left < right &&
              box.top < bottom
            );
          })
          .map((other) => other.textContent!.trim() || other.className);
        return {
          hits,
          spill: right - el.getBoundingClientRect().right,
          height: el.getBoundingClientRect().height,
          page: document.documentElement.scrollWidth - window.innerWidth,
        };
      });
      expect(found.hits, `${state} ${width}px`).toEqual([]);
      expect(found.spill, `${state} ${width}px`).toBeLessThanOrEqual(0.5);
      expect(found.height, `${state} ${width}px`).toBe(width > 1000 ? 48 : 96);
      expect(found.page, `${state} ${width}px`).toBeLessThanOrEqual(0);
    }
  }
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
  await expect(page.getByText("再展開を要求しています")).toBeVisible();
  await expect(redeployButton).toBeDisabled();
  expect(deploymentRequests).toEqual([null]);

  allowPostResponse.resolve();
  await expect(redeployButton).toBeDisabled();
  const meta = page.locator(".problem-meta");
  await expect(meta).toContainText("再展開待機中");

  await emitSse(
    page,
    "/api/v1/contestant/problems/A01/deployments/stream",
    "deployment",
    { deployment: completedDeployment },
  );
  await expect(page.getByText(/#1 完了/)).toBeVisible();
  await expect(meta).toContainText("再展開完了");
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
  await expect(page.getByText(/#1 完了/)).toBeVisible();
  await expect(redeployButton).toBeEnabled();
  expect(deploymentListRequests).toBe(1);
});

test("非表示タブではSSEを接続せず、再表示時に1回、接続遅延時は2回再取得する", async ({
  page,
}) => {
  const streams = [
    "/api/v1/contestant/answers/stream",
    "/api/v1/contestant/problems/B02/deployments/stream",
  ];
  await installCompetitionApi(page);
  await page.addInitScript(() =>
    Object.defineProperty(document, "hidden", {
      configurable: true,
      get: () => true,
    }),
  );
  let refetches = 0;
  page.on("request", (request) => {
    if (request.url().endsWith("/api/v1/contestant/schedule")) refetches += 1;
  });
  await page.goto("/problems/B02");
  await expect(page.getByLabel("回答", { exact: true })).toBeEnabled();
  expect(await openStreams(page)).toEqual([]);

  // 接続が完了したら、待機せずに再取得する。
  refetches = 0;
  await setTabHidden(page, false);
  expect(await openStreams(page)).toEqual(streams);
  await emitSse(page, streams[0]!, "ready", {});
  await expect.poll(() => refetches, { timeout: 1000 }).toBe(1);
  await page.waitForTimeout(2500);
  expect(refetches).toBe(1);

  // すぐ再表示すれば接続を維持し、非表示のままなら数秒後に切断する。
  await setTabHidden(page, true);
  await page.waitForTimeout(500);
  await setTabHidden(page, false);
  await page.waitForTimeout(2500);
  expect(await openStreams(page)).toEqual(streams);
  await setTabHidden(page, true);
  await expect.poll(() => openStreams(page)).toEqual([]);
  expect(refetches).toBe(1);

  // 接続が遅れたら完了を待たずに再取得し、接続完了までの変更を反映するため接続後にもう1回再取得する。
  await setTabHidden(page, false);
  await expect.poll(() => refetches).toBe(2);
  await emitSse(page, streams[0]!, "ready", {});
  await expect.poll(() => refetches, { timeout: 1000 }).toBe(3);
  await page.waitForTimeout(2500);
  expect(refetches).toBe(3);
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
    page.getByRole("status").filter({ hasText: /再提出まで/ }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: /^回答を提出(?:\s*↗)?$/ }),
  ).toBeDisabled();
  await page.clock.setFixedTime(new Date("2026-09-02T12:00:03+09:00"));
  await expect(
    page.getByRole("button", { name: /^回答を提出(?:\s*↗)?$/ }),
  ).toBeEnabled();
});

test("問題一覧と提出履歴は、互いのリンクで行き来できる", async ({ page }) => {
  await installCompetitionApi(page);
  await page.goto("/problems");
  await page.getByRole("link", { name: "提出履歴" }).click();
  await expect(page).toHaveURL(/\/activity$/);
  await expect(page.locator(".header-menu .is-current")).toHaveText("問題");
  await page.getByRole("link", { name: "問題一覧へ戻る" }).click();
  await expect(page).toHaveURL(/\/problems$/);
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
  await expect(page.locator(".header-rank")).toHaveCount(0);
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

test("問題一覧の文字の下端は、状態の有無によらずどの行でも揃う", async ({
  page,
}) => {
  await installCompetitionApi(page, {
    nextSubmittableAt: { A02: "2026-09-02T12:32:00+09:00" },
  });
  for (const width of [1440, 1200, 900]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/problems");
    await expect(page.locator(".problem-cooldown-badge")).toHaveCount(1);
    await page.evaluate(() => document.fonts.ready);
    const rows = await page.locator("a.problem-row").evaluateAll((elements) =>
      elements.map((row) => {
        const top = row.getBoundingClientRect().top;
        // A zero-height inline block sits on its line's baseline.
        const baseline = (selector: string) => {
          const mark = document.createElement("i");
          mark.style.cssText = "display:inline-block;width:0;height:0";
          row.querySelector(selector)!.prepend(mark);
          const y = mark.getBoundingClientRect().bottom - top;
          mark.remove();
          return y;
        };
        const badge = row.querySelector(".problem-cooldown-badge");
        return {
          height: row.getBoundingClientRect().height,
          baselines: [
            ".problem-id b",
            ".problem-score-value b",
            ".problem-category",
            ".problem-title-text",
          ].map(baseline),
          spill: badge
            ? badge.getBoundingClientRect().right -
              badge.parentElement!.getBoundingClientRect().right
            : 0,
        };
      }),
    );
    const expected = rows[0]!.baselines[0]!;
    for (const row of rows) {
      expect(row.height).toBe(rows[0]!.height);
      expect(row.spill).toBeLessThanOrEqual(0);
      for (const y of row.baselines)
        expect(Math.abs(y - expected)).toBeLessThan(0.6);
    }
  }
});

test("以前のデモで止めた時計が残っていても、待ち時間は提出間隔を超えない", async ({
  page,
}) => {
  await installCompetitionApi(page, {
    nextSubmittableAt: { A02: "2026-09-02T12:10:00+09:00" },
  });
  await page.route("**/runtime-config.js", (route) =>
    route.fulfill({
      contentType: "application/javascript",
      body: "window.__ICTSC_RUNTIME_CONFIG__={demoMode:true};",
    }),
  );
  await page.addInitScript(() =>
    localStorage.setItem(
      "ictsc-demo-now",
      String(Date.parse("2026-06-01T00:00:00Z")),
    ),
  );
  await page.goto("/problems");
  await expect(page.locator(".competition-clock .clock-part")).toHaveText(
    "デモ",
  );
  await expect(page.locator(".problem-cooldown-badge")).toHaveText(
    "再提出まで10分",
  );
});

test("本文は右端まで揃い、字間が広がりすぎる段落だけ左揃えにする @layout", async ({
  browserName,
  page,
}) => {
  // LinuxのWebKitは、justifyでも日本語の字間を広げない（Safariは広げる）。
  const spreadsJapanese = !(
    browserName === "webkit" && process.platform === "linux"
  );
  const plain =
    "監視の記録を見ると、応答しなくなる直前まで目立った変化はなく、機器にも異常は残っていません。".repeat(
      5,
    );
  const url = `https://docs.example.com/${"operations-and-recovery".repeat(3)}`;
  await installCompetitionApi(page, {
    problemBodies: { B02: `${plain}\n\n詳しくは ${url} を参照してください。` },
  });
  for (const width of [1440, 900, 375]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/problems/B02");
    const paragraphs = page.locator(".reading-copy .markdown > p");
    await expect(paragraphs.nth(0)).toHaveCSS("text-align", "justify");
    await expect(paragraphs.nth(1)).toHaveCSS("text-align", "left");
    if (!spreadsJapanese) continue;
    const short = await paragraphs.nth(0).evaluate((element) => {
      const range = document.createRange();
      range.selectNodeContents(element);
      const { right } = element.getBoundingClientRect();
      return [...range.getClientRects()]
        .slice(0, -1)
        .map((line) => right - line.right);
    });
    expect(short.length).toBeGreaterThan(3);
    for (const gap of short) expect(Math.abs(gap)).toBeLessThan(1.5);
  }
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
  await expect(link.locator(".rail-cooldown")).toHaveText("再提出まで10分");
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

test("過去の回答の表示やブラウザの戻る・進むでも書きかけの本文と添付が残る", async ({
  page,
}) => {
  const answers = [3, 2, 1].map((number) => ({
    number,
    submittedAt: `2026-09-02T1${number - 1}:00:00+09:00`,
    score: number * 10,
  }));
  await installCompetitionApi(page, {
    allowAttachments: ["B02"],
    answers: { B02: answers },
  });
  await page.goto("/problems/B02");
  const field = page.getByLabel("回答", { exact: true });
  await field.fill("書きかけの回答");
  await page.getByRole("button", { name: /ログの添付/ }).click();
  await page.locator(".log-composer textarea").fill("kernel: oops");
  await page.getByRole("button", { name: "添付", exact: true }).click();

  const shown = page.locator("#selected-answer");
  const expectAnswer = async (number: number | null) => {
    if (number === null) await expect(shown).toHaveCount(0);
    else await expect(shown).toContainText(`提出${number}の本文`);
    await expect(
      page.locator('#answer-history a[aria-current="true"]'),
    ).toHaveText(number === null ? [] : [`#${number} を見る`]);
    await expect(field).toHaveValue("書きかけの回答");
    await expect(page.locator(".answer-attachment-list")).toContainText(
      "log-1.txt",
    );
  };
  await page.getByRole("link", { name: "回答 #3 の内容" }).click();
  await expectAnswer(3);
  await page.getByRole("link", { name: "回答 #1 の内容" }).click();
  await expectAnswer(1);
  await page.goBack();
  await expectAnswer(3);
  await page.goBack();
  await expectAnswer(null);
  await page.goForward();
  await expectAnswer(3);
});

test("過去の回答を切り替えた際、取得完了前に前の回答本文を新しい番号で表示しない", async ({
  page,
}) => {
  await installCompetitionApi(page, {
    answers: {
      B02: [
        { number: 2, submittedAt: "2026-09-02T11:20:00+09:00", score: null },
        { number: 1, submittedAt: "2026-09-02T11:00:00+09:00", score: 120 },
      ],
    },
  });
  const answered = deferred();
  await page.route("**/answers/1", async (route) => {
    await answered.promise;
    await route.fallback();
  });
  await page.goto("/problems/B02?answer=2");
  const shown = page.locator("#selected-answer");
  await expect(shown).toContainText("提出2の本文");
  await page.getByRole("link", { name: "回答 #1 の内容" }).click();
  await expect(shown.locator("h3")).toContainText("提出 #1");
  await expect(shown).not.toContainText("提出2の本文");
  answered.resolve();
  await expect(shown).toContainText("提出1の本文");
});

test("提出履歴から開くと、問題文の下にある該当の回答までスクロールする", async ({
  page,
}) => {
  await installCompetitionApi(page, {
    problemBodies: {
      B02: `${"長い問題文です。\n\n".repeat(80)}\n\n\`\`\`mermaid\nflowchart TD\n  a --> b --> c\n\`\`\``,
    },
    answers: {
      B02: [
        { number: 2, submittedAt: "2026-09-02T11:50:00+09:00", score: null },
        { number: 1, submittedAt: "2026-09-02T11:00:00+09:00", score: 120 },
      ],
    },
  });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/activity");
  await page.getByRole("link", { name: "B02の回答 #1 を見る" }).click();
  const heading = page.getByRole("heading", {
    name: /提出 #1・.*・120点/,
  });
  await expect(page.locator("#selected-answer")).toContainText("提出1の本文");
  await expect(page.locator(".mermaid-diagram.is-rendered")).toHaveCount(1);
  await expect(heading).toBeInViewport({ ratio: 1 });
  await page.goto("/problems/B02?answer=2#selected-answer");
  await expect(page.locator("#selected-answer")).toContainText("提出2の本文");
  await expect(
    page.getByRole("heading", { name: /提出 #2・.*・採点中/ }),
  ).toBeInViewport({ ratio: 1 });
});

async function openDraftTab(context: BrowserContext) {
  const page = await context.newPage();
  const { submissions } = await installCompetitionApi(page);
  await page.goto("/problems/B02");
  const field = page.getByLabel("回答", { exact: true });
  await expect(field).toBeEnabled();
  const conflict = page.locator(".draft-conflict");
  return {
    page,
    submissions,
    field,
    conflict,
    others: conflict.locator("pre"),
  };
}
/** localStorage の容量超過を再現し、このタブでの保存だけを失敗させる。 */
async function failSaves(page: Page, fail: boolean) {
  await page.evaluate((value) => {
    const storage = Storage.prototype as Storage & {
      workingSetItem?: Storage["setItem"];
    };
    storage.workingSetItem ??= storage.setItem;
    storage.setItem = value
      ? () => {
          throw new DOMException("quota", "QuotaExceededError");
        }
      : storage.workingSetItem;
  }, fail);
}

test("2つのタブで編集した下書きは、使う下書きを選ぶまで両方残る", async ({
  context,
}) => {
  const open = () => openDraftTab(context);
  const first = await open();
  const second = await open();

  // 未編集のタブは、ほかのタブで保存された下書きに追従する。
  await first.field.fill("一つ目の文");
  await expect(second.field).toHaveValue("一つ目の文");
  await expect(second.conflict).toHaveCount(0);

  // 両方のタブで編集すると、それぞれのタブに別タブの下書きが表示される。
  await second.field.fill("二つ目の文");
  await expect(first.conflict.locator("pre")).toHaveText("二つ目の文");
  await expect(second.conflict.locator("pre")).toHaveText("一つ目の文");
  await expect(first.field).toHaveValue("一つ目の文");
  await first.field.fill("一つ目の文の続き");
  await expect(second.conflict.locator("pre")).toHaveText("一つ目の文の続き");
  await expect(second.field).toHaveValue("二つ目の文");

  // 片方を閉じて、もう片方を再読み込みしても両方の下書きが残る。
  await first.page.close();
  await second.page.reload();
  await expect(second.field).toHaveValue("一つ目の文の続き");
  await expect(second.conflict.locator("pre")).toHaveText("二つ目の文");

  const third = await open();
  await expect(third.conflict).toBeVisible();
  await second.conflict
    .getByRole("button", { name: "別のタブの下書きを使う" })
    .click();
  for (const tab of [second, third]) {
    await expect(tab.conflict).toHaveCount(0);
    await expect(tab.field).toHaveValue("二つ目の文");
  }
  await third.page.reload();
  await expect(third.field).toHaveValue("二つ目の文");
  await expect(third.conflict).toHaveCount(0);
});

test("選択前に閉じたタブの下書きも別のタブの編集で消えない", async ({
  context,
}) => {
  const first = await openDraftTab(context);
  const second = await openDraftTab(context);
  await first.field.fill("一つ目の文");
  await expect(second.field).toHaveValue("一つ目の文");
  await second.field.fill("二つ目の文");
  await expect(second.others).toHaveText(["一つ目の文"]);
  await second.page.close();

  const third = await openDraftTab(context);
  await expect(third.field).toHaveValue("二つ目の文");
  await third.field.fill("三つ目の文");
  await third.field.fill("三つ目の文の続き");
  const expectOthers = async () => {
    await expect(third.others).toHaveCount(2);
    for (const text of ["一つ目の文", "二つ目の文"])
      await expect(third.others.filter({ hasText: text })).toHaveCount(1);
  };
  await expectOthers();
  await third.page.reload();
  await expectOthers();
  await expect(third.field).toHaveValue("三つ目の文の続き");
});

test("保存に失敗した下書きは、別のタブの編集や選択で消えない", async ({
  context,
}) => {
  const first = await openDraftTab(context);
  const second = await openDraftTab(context);
  await failSaves(first.page, true);
  await first.field.fill("保存できない文");
  await expect(first.page.getByText(/下書きを保存できません/)).toBeVisible();
  await second.field.fill("別のタブの文");
  await first.page.waitForTimeout(300);
  await expect(first.field).toHaveValue("保存できない文");

  // 保存できるようになると、両方の下書きが候補に残る。
  await failSaves(first.page, false);
  await first.field.fill("保存できた文");
  await expect(first.others).toHaveText(["別のタブの文"]);
  await expect(second.others).toHaveText(["保存できた文"]);

  // 選んだ下書きの保存に失敗した場合は、候補を消さず保存済みとも表示しない。
  await failSaves(first.page, true);
  await first.conflict
    .getByRole("button", { name: "別のタブの下書きを使う" })
    .click();
  await expect(first.page.getByText(/下書きを保存できません/)).toBeVisible();
  await expect(first.conflict).not.toContainText("保存済み");
  await expect(first.field).toHaveValue("保存できた文");
  await expect(first.others).toHaveText(["別のタブの文"]);
  await expect(second.others).toHaveText(["保存できた文"]);

  // 別のタブで下書きを選んでも、保存に失敗した入力内容は画面に残る。
  await first.field.fill("まだ保存できない文");
  await second.conflict
    .getByRole("button", { name: "このタブの下書きを使う" })
    .click();
  await expect(second.conflict).toHaveCount(0);
  await first.page.waitForTimeout(300);
  await expect(first.field).toHaveValue("まだ保存できない文");
});

test("保存できるようになってから選ぶと、同じタブの古い下書きは候補に戻らない", async ({
  context,
}) => {
  const first = await openDraftTab(context);
  const second = await openDraftTab(context);
  await first.field.fill("一つ目の文");
  await expect(second.field).toHaveValue("一つ目の文");
  await second.field.fill("二つ目の文");
  await expect(first.others).toHaveText(["二つ目の文"]);
  await failSaves(first.page, true);
  await first.field.fill("直した文");
  await expect(first.page.getByText(/下書きを保存できません/)).toBeVisible();

  await failSaves(first.page, false);
  await first.conflict
    .getByRole("button", { name: "このタブの下書きを使う" })
    .click();
  await expect(second.field).toHaveValue("直した文");
  await first.page.reload();
  for (const tab of [first, second]) {
    await expect(tab.field).toHaveValue("直した文");
    await expect(tab.conflict).toHaveCount(0);
  }
});

test("確認ダイアログの表示中に別タブで下書きが変わっても、確認済みの内容を提出する", async ({
  context,
}) => {
  const first = await openDraftTab(context);
  const second = await openDraftTab(context);
  await first.field.fill("確認した文");
  await expect(second.field).toHaveValue("確認した文");
  await second.page.getByRole("button", { name: "回答を提出" }).click();
  const dialog = second.page.locator(".answer-confirm-dialog");
  await expect(dialog).toContainText("確認した文");

  await first.field.fill("あとから書き換えた文");
  await expect(second.field).toHaveValue("あとから書き換えた文");
  await expect(dialog.locator(".markdown")).toHaveText("確認した文");
  await expect(dialog.locator(".confirmation-dialog-note")).toContainText(
    /^\s*5 \//,
  );
  await dialog.getByRole("button", { name: "提出する" }).click();
  await expect(second.page.getByText("回答を提出しました")).toBeVisible();
  expect(second.submissions).toEqual(["確認した文"]);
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
    "20px",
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
  ).toHaveCSS("font-size", "16px");
});

test("添付できる問題でも回答欄は横にスクロールせず、添付ボタンの枠も切れない", async ({
  page,
}) => {
  await installCompetitionApi(page, { allowAttachments: ["B02"] });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/problems/B02");
  const panel = page.locator(".answer-section");
  const attach = panel.getByRole("button", { name: /ログの添付/ });
  await expect(attach).toBeVisible();
  const overflow = () =>
    panel.evaluate((element) => element.scrollWidth - element.clientWidth);
  expect(await overflow()).toBe(0);
  // The panel clips at its edges; the button's hover border must fit.
  const [panelBox, attachBox] = await Promise.all([
    panel.boundingBox(),
    attach.boundingBox(),
  ]);
  expect(attachBox!.x).toBeGreaterThanOrEqual(panelBox!.x);
  expect(attachBox!.x + attachBox!.width).toBeLessThanOrEqual(
    panelBox!.x + panelBox!.width,
  );
  await attach.click();
  expect(await overflow()).toBe(0);
});

test("図の上下の線は、どの画面幅でもページの8pxのグリッドに乗る", async ({
  page,
}) => {
  const body = [
    '![構成](/images/network.png "6x12")',
    "",
    "段落",
    "",
    "```mermaid 6x9",
    "flowchart LR",
    "  client --> nginx --> sock --> app",
    "  batch -. 削除 .-> sock",
    "```",
    "",
    "段落",
    "",
    "```mermaid",
    "flowchart TD",
    "  a --> b",
    "```",
    "",
    "最後の段落",
  ].join("\n");
  await installCompetitionApi(page, { problemBodies: { B02: body } });
  await page.route("**/api/v1/contestant/images/*", (route) =>
    route.fulfill({
      contentType: "image/svg+xml",
      body: '<svg xmlns="http://www.w3.org/2000/svg" width="696" height="384"/>',
    }),
  );
  await page.goto("/problems/B02");
  const text = page.locator(".reading-copy .markdown");
  await expect(text.locator(".mermaid-diagram.is-rendered")).toHaveCount(2);
  for (const width of [1532, 1440, 1200, 900, 375]) {
    await page.setViewportSize({ width, height: 900 });
    // The rules are 7px in from each figure's edges, so they are on the
    // grid when the edges are; the figure is in the middle between them.
    await expect
      .poll(() =>
        text.evaluate((root) =>
          [...root.querySelectorAll<HTMLElement>(".is-figure")].map((block) => {
            const box = block.getBoundingClientRect();
            const off = (y: number) => {
              const rest = (((y + window.scrollY) % 8) + 8) % 8;
              return Math.min(rest, 8 - rest) < 0.3;
            };
            const svg = block.querySelector("svg")?.getBoundingClientRect();
            const uneven = svg
              ? Math.abs(svg.top - box.top - (box.bottom - svg.bottom))
              : 0;
            return off(box.top) && off(box.bottom) && uneven < 0.5;
          }),
        ),
      )
      .toEqual([true, true, true]);
  }
});

test("問題文の見出し・箇条書き・表・コード・引用・区切り線・数式の後も、本文は同じ行に戻る", async ({
  page,
}) => {
  const body = [
    "## 状況",
    "",
    "指定されたサービスに接続できません。",
    "",
    "- 箇条書き",
    "  - 入れ子",
    "",
    "段落",
    "",
    "### 小見出し",
    "",
    "| ホスト | アドレス |",
    "| --- | --- |",
    "| router-a | 10.20.1.1 |",
    "",
    "段落",
    "",
    "```bash",
    "ip route show",
    "```",
    "",
    "段落",
    "",
    "> 引用",
    "",
    "---",
    "",
    "$$",
    "T = \\frac{1}{2} m v^2",
    "$$",
    "",
    "最後の段落",
  ].join("\n");
  await installCompetitionApi(page, { problemBodies: { B02: body } });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/problems/B02");
  const text = page.locator(".reading-copy .markdown");
  await expect(text.locator(".katex-display")).toBeVisible();
  await expect(text.locator("table")).toBeVisible();
  // Every block starts on a 32px line of the text, measured from its top.
  await expect
    .poll(() =>
      text.evaluate((root) => {
        const top = root.getBoundingClientRect().top;
        return [...root.children]
          .map((block) => {
            const offset = (block.getBoundingClientRect().top - top) % 32;
            return Math.min(offset, 32 - offset);
          })
          .filter((offset) => offset > 0.5).length;
      }),
    )
    .toBe(0);
});

// @layout の付いたテストは Safari と同じ系統の WebKit でも走る（playwright.config.ts）。
for (const paths of [
  ["/problems", "/problems/B02", "/problems/A01"],
  ["/ranking", "/guide", "/activity"],
  ["/announces", "/profile", "/guide/rule", "/guide/teams"],
])
  test(`箱・罫線・列・文字の下端・文字サイズがグリッドを守る @layout ${paths.join(" ")}`, async ({
    page,
  }) => {
    test.setTimeout(90_000);
    await installCompetitionApi(page, {
      allowAttachments: ["B02"],
      problemBodies: { B02: wideTable },
      answers: {
        B02: [
          { number: 2, submittedAt: "2026-09-02T11:50:00+09:00", score: null },
          { number: 1, submittedAt: "2026-09-02T11:00:00+09:00", score: 120 },
        ],
      },
      deployments: { B02: [completedDeployment] },
      redeployRules: {
        A01: { redeployable: false, penalty_threshold: null },
      },
      // 得点の横や下に状態が付いても、行はずれない。
      nextSubmittableAt: { A02: "2026-09-02T12:32:00+09:00" },
    });
    await expectOnGrid(page, paths);
  });

/** 別のタブが保存した下書きを、ページを開く前に置く。 */
async function saveOtherDrafts(page: Page, bodies: string[]) {
  await page.addInitScript((bodies) => {
    for (const [index, body] of bodies.entries())
      localStorage.setItem(
        `regalia/draft/v1/alice/12/B02/tab-${index}`,
        JSON.stringify({
          body,
          savedAt: "2026-09-02T02:50:00.000Z",
          tab: `tab-${index}`,
        }),
      );
  }, bodies);
}

test("選択中の回答と下書き競合の表示もグリッドを守る @layout", async ({
  page,
}) => {
  test.setTimeout(90_000);
  await installCompetitionApi(page, {
    answers: {
      B02: [
        { number: 1, submittedAt: "2026-09-02T11:00:00+09:00", score: 120 },
      ],
    },
    answerAttachments: [
      { name: "syslog.txt", size: 12, content: "kernel: oops" },
    ],
  });
  await saveOtherDrafts(page, ["別のタブの文", "三つ目のタブの文"]);
  await page.goto("/problems/B02?answer=1#selected-answer");
  await expect(page.locator("#selected-answer")).toContainText("syslog.txt");
  await expect(page.locator(".draft-conflict summary")).toHaveCount(2);
  await expectShownOnGrid(page, "/problems/B02?answer=1");
});

test("ログイン前の画面もグリッドを守る @layout", async ({ page }) => {
  await installCompetitionApi(page);
  await page.route("**/api/v1/viewer", (route) =>
    fulfillJson(route, { viewer: { state: "ANONYMOUS" } }),
  );
  await expectOnGrid(page, ["/signin/"]);
  expect((await page.locator("header").first().boundingBox())!.height).toBe(48);
});

test("フッターは、短いページでは画面の下端に、長いページでは中身の後に来る", async ({
  page,
}) => {
  await installCompetitionApi(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  const footer = page.locator(".site-footer");
  const bottom = async () => {
    const box = (await footer.boundingBox())!;
    return box.y + box.height;
  };

  await page.goto("/ranking");
  await expect(page.locator(".ranking-row.is-team")).toBeVisible();
  await expect(footer.locator("span")).toHaveText([
    "競技システム REGALIA",
    "ICTSC 2026",
  ]);
  expect(await bottom()).toBeCloseTo(900, 0);
  // The page keeps its width inside the frame that lowers the footer.
  expect((await page.locator("main").boundingBox())!.width).toBeGreaterThan(
    1400,
  );

  await page.goto("/problems/B02");
  await expect(page.locator(".reading-copy .markdown")).toBeVisible();
  await page.setViewportSize({ width: 1440, height: 400 });
  expect(await bottom()).toBeGreaterThan(400);
});

test("ヘッダーのメニューは、どのページでも同じ位置にある", async ({ page }) => {
  await installCompetitionApi(page);
  for (const width of [1440, 1200]) {
    await page.setViewportSize({ width, height: 900 });
    const left: number[] = [];
    for (const path of ["/problems", "/problems/B02"]) {
      await page.goto(path);
      const link = page.locator(".header-menu a").first();
      await expect(link).toBeVisible();
      await page.evaluate(() => document.fonts.ready);
      left.push((await link.boundingBox())!.x);
    }
    expect(left[1]).toBeCloseTo(left[0]!, 0);
  }
});

test("大会案内は1つのメニューから開き、3つのページを切り替える", async ({
  page,
}) => {
  await installCompetitionApi(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/problems");
  const menu = page.locator(".header-menu");
  await expect(menu.getByRole("link", { name: "チーム" })).toHaveCount(0);
  await expect(menu.getByRole("link", { name: "ルール" })).toHaveCount(0);
  await menu.getByRole("link", { name: "大会案内" }).click();
  await expect(page).toHaveURL(/\/guide$/);

  const switcher = page.getByRole("navigation", { name: "大会案内" });
  for (const [name, path] of [
    ["ルール", "/guide/rule"],
    ["チーム", "/guide/teams"],
    ["スケジュール", "/guide"],
  ]) {
    await switcher.getByRole("link", { name }).click();
    await expect(page).toHaveURL(new RegExp(`${path}$`));
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(name!);
    await expect(switcher.locator('[aria-current="page"]')).toHaveText(name!);
    // The header's entry stays marked on all three.
    await expect(menu.locator(".is-current")).toHaveText("大会案内");
  }

  // The old addresses lead to the new ones, with their query and anchor.
  for (const [from, to] of [
    ["/schedule", "/guide"],
    ["/rule", "/guide/rule"],
    ["/teams", "/guide/teams"],
  ]) {
    await page.goto(`${from}?q=1#part`);
    await expect(page).toHaveURL(new RegExp(`${to}\\?q=1#part$`));
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  }

  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/problems");
  await menu.getByRole("link", { name: "大会案内" }).click();
  await expect(page).toHaveURL(/\/guide$/);
});

test("提出履歴とスケジュールの表は、どの幅でも本文の幅に収まる", async ({
  page,
}) => {
  await installCompetitionApi(page, {
    answers: {
      B02: [
        { number: 1, submittedAt: "2026-09-02T11:00:00+09:00", score: 120 },
      ],
    },
  });
  for (const path of ["/activity", "/guide"])
    for (const width of [1440, 1000, 761, 375]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(path);
      const table = page.locator(".data-table");
      await expect(table.locator("tbody tr").first()).toBeVisible();
      expect(
        await table.evaluate(
          (element) =>
            element.getBoundingClientRect().right -
            element.parentElement!.getBoundingClientRect().right,
        ),
        `${path} ${width}px`,
      ).toBeLessThanOrEqual(1);
    }
});

test("Webフォントを読み込めなくても、問題一覧はグリッドを守る @layout", async ({
  page,
}) => {
  await page.route(/fonts\.(googleapis|gstatic)\.com/, (route) =>
    route.abort(),
  );
  await installCompetitionApi(page, {
    nextSubmittableAt: { A02: "2026-09-02T12:32:00+09:00" },
  });
  await expectOnGrid(page, ["/problems"]);
});

test("表の罫線は、暗い表示でもどのページでも同じ太さと色になる", async ({
  page,
}) => {
  await page.addInitScript(() => localStorage.setItem("ictsc/theme", "dark"));
  await installCompetitionApi(page, {
    problemBodies: { B02: "| a | b |\n| --- | --- |\n| 1 | 2 |" },
  });
  const rules = new Set<string>();
  for (const [path, rows] of [
    ["/problems", ".problem-row"],
    ["/problems/B02", ".markdown :is(th, td), .problem-rail-group > a"],
    ["/ranking", ".ranking-row:not(.ranking-heading)"],
    ["/guide", ".data-table :is(th, td)"],
    ["/announces", ".notice-entry"],
  ] as const) {
    await page.goto(path);
    await expect(page.locator(rows).first()).toBeVisible();
    for (const rule of await page.locator(rows).evaluateAll((elements) =>
      elements.map((element) => {
        // A row draws its rule as a border, a table cell as an inset shadow.
        const style = getComputedStyle(element);
        const shadow = /^(rgb\([^)]*\)) 0px -(\S+) 0px 0px inset$/.exec(
          style.boxShadow,
        );
        return shadow
          ? `${shadow[2]} ${shadow[1]}`
          : `${style.borderBottomWidth} ${style.borderBottomColor}`;
      }),
    ))
      rules.add(rule);
  }
  expect([...rules]).toEqual(["1px rgb(74, 74, 74)"]);
});

test("取り込める上限の長さの題名とカテゴリでも、一覧の行は増えず重ならない", async ({
  page,
}) => {
  // backend/internal/adapter/github/content_master.go の上限。
  const longest = { title: "漢".repeat(20), category: "漢".repeat(8) };
  // B02 は受付中、A01 は受付時間外で題名の前にラベルが付く。
  await installCompetitionApi(page, { labels: { B02: longest, A01: longest } });
  for (const width of [1440, 1280, 1024, 900, 768, 375]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/problems");
    await expect(page.locator("a.problem-row").first()).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    const rows = await page.locator("a.problem-row").evaluateAll((elements) =>
      elements.map((row) => {
        const range = document.createRange();
        range.selectNodeContents(row.querySelector(".problem-category")!);
        const category = range.getBoundingClientRect();
        const title = row
          .querySelector(".problem-title")!
          .getBoundingClientRect();
        const text = row.querySelector(".problem-title-text")!;
        return {
          height: row.getBoundingClientRect().height,
          apart: category.right <= title.left || category.top >= title.bottom,
          whole: text.scrollWidth <= text.clientWidth,
        };
      }),
    );
    expect(new Set(rows.map((row) => row.height)).size, `${width}px`).toBe(1);
    expect(rows.every((row) => row.apart)).toBe(true);
    if (width >= 1024) expect(rows.every((row) => row.whole)).toBe(true);
    if (width < 1280) continue;
    await page.goto("/problems/B02");
    const heading = page.getByRole("heading", { level: 1 });
    await expect(heading).toContainText(longest.title);
    await page.evaluate(() => document.fonts.ready);
    expect(
      await heading.evaluate(
        (element) =>
          element.getBoundingClientRect().height /
          parseFloat(getComputedStyle(element).lineHeight),
      ),
    ).toBeCloseTo(1, 1);
  }
});

const wideTable = [
  "| ホスト | アドレス | 説明 |",
  "| --- | --- | --- |",
  "| router-a | 10.20.1.1/24 | 拠点の入口にあるルータで、外部との接続と社内の経路の両方を受け持っています。設定は毎朝保存されます |",
  "",
  "本文",
].join("\n");

test("回答欄は初期表示で画面に収まる高さで開き、プレビューも同じ高さになる", async ({
  page,
}) => {
  await installCompetitionApi(page, {
    allowAttachments: ["B02"],
    nextSubmittableAt: { B02: "2026-09-02T12:10:00+09:00" },
    answers: {
      B02: [
        { number: 1, submittedAt: "2026-09-02T11:50:00+09:00", score: null },
      ],
    },
  });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/problems/B02");
  const field = page.getByLabel("回答", { exact: true });
  await expect(page.locator(".answer-cooldown")).toBeVisible();
  await expect(field).toHaveCSS("height", "456px");
  await expect(page.locator(".button-submit")).toBeInViewport({ ratio: 1 });

  await page.getByRole("switch", { name: "プレビュー" }).click();
  const preview = page.locator(".answer-preview");
  await expect(preview).toHaveCSS("height", "456px");
  await page.locator(".answer-resizer").press("ArrowUp");
  await expect(preview).toHaveCSS("height", "480px");
  await page.locator(".answer-resizer").press("Escape");

  await page.getByRole("switch", { name: "プレビュー" }).click();
  for (const [width, height, expected] of [
    [1440, 600, "240px"],
    [1440, 1600, "1120px"],
    [900, 900, "240px"],
    [375, 900, "280px"],
  ] as const) {
    await page.setViewportSize({ width, height });
    await expect(field).toHaveCSS("height", expected);
  }
});

test("下書きの選択が出ても、提出ボタンは初期表示で画面に収まる", async ({
  page,
}) => {
  await installCompetitionApi(page, {
    allowAttachments: ["B02"],
    nextSubmittableAt: { B02: "2026-09-02T12:10:00+09:00" },
    answers: {
      B02: [
        { number: 1, submittedAt: "2026-09-02T11:50:00+09:00", score: null },
      ],
    },
  });
  await saveOtherDrafts(page, ["別のタブの文"]);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/problems/B02");
  await expect(page.locator(".draft-conflict")).toBeVisible();
  await expect(page.locator(".answer-cooldown")).toBeVisible();
  await expect(page.locator(".button-submit")).toBeInViewport({ ratio: 1 });
});

test("回答欄を狭めると、その分だけ問題文が広がる", async ({ page }) => {
  await installCompetitionApi(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/problems/B02");
  const text = page.locator(".reading-copy .markdown");
  const answer = page.locator(".answer-section");
  await expect(text).toBeVisible();
  const before = (await text.boundingBox())!;
  const answerBefore = (await answer.boundingBox())!;
  const grip = (await page.locator(".answer-resizer").boundingBox())!;
  await page.mouse.move(grip.x + 8, grip.y + 8);
  await page.mouse.down();
  await page.mouse.move(grip.x + 68, grip.y + 8, { steps: 4 });
  await page.mouse.up();
  const narrowed = answerBefore.width - (await answer.boundingBox())!.width;
  expect(narrowed).toBeGreaterThan(40);
  expect((await text.boundingBox())!.width - before.width).toBeCloseTo(
    narrowed,
    0,
  );
});

test("回答欄の角をつかんで動かすと、角は同じだけ動く", async ({ page }) => {
  await installCompetitionApi(page);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/problems/B02");
  const grip = page.locator(".answer-resizer");
  await expect(page.locator(".reading-copy .markdown")).toBeVisible();
  const before = (await grip.boundingBox())!;
  await page.mouse.move(before.x + 8, before.y + 8);
  await page.mouse.down();
  await page.mouse.move(before.x - 192, before.y + 8, { steps: 8 });
  await page.mouse.up();
  expect((await grip.boundingBox())!.x - before.x).toBeCloseTo(-200, 0);
});

test("回答欄を広げて本文が狭くなると、表も本文の幅に収まり直す", async ({
  page,
}) => {
  await installCompetitionApi(page, { problemBodies: { B02: wideTable } });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/problems/B02");
  const table = page.locator(".markdown table.is-on-grid");
  await expect(table).toBeVisible();
  const spill = () =>
    table.evaluate(
      (element) =>
        element.getBoundingClientRect().right -
        element.closest(".markdown")!.getBoundingClientRect().right,
    );
  const before = (await table.boundingBox())!.width;
  expect(await spill()).toBeLessThanOrEqual(1);
  const grip = (await page.locator(".answer-resizer").boundingBox())!;
  await page.mouse.move(grip.x + 8, grip.y + 8);
  await page.mouse.down();
  await page.mouse.move(grip.x - 192, grip.y + 8, { steps: 8 });
  await page.mouse.up();
  await expect
    .poll(async () => (await table.boundingBox())!.width)
    .toBeLessThan(before);
  await expect.poll(spill).toBeLessThanOrEqual(1);
  await expectEdges(page);
});

test("書体が届いたあとも、表は届いた書体の列幅になっている", async ({
  page,
}) => {
  // fonts.ready のあとに届く書体があり、その前に測った幅が残ることがあった。
  await installCompetitionApi(page);
  await page.setViewportSize({ width: 375, height: 900 });
  await page.goto("/problems/A02");
  const cells = page.locator(".markdown th");
  await expect(cells.first()).toBeVisible();
  const widths = () =>
    cells.evaluateAll((elements) =>
      elements.map((cell) => Math.round(cell.getBoundingClientRect().width)),
    );
  await page.waitForLoadState("networkidle");
  const settled = await widths();
  // 幅を変えて戻すと、必ず測り直す。
  await page.setViewportSize({ width: 340, height: 900 });
  await page.waitForTimeout(200);
  await page.setViewportSize({ width: 375, height: 900 });
  await page.waitForTimeout(200);
  expect(settled).toEqual(await widths());
});

test("狭い画面の表は、アドレスを途中で折らず横にスクロールする", async ({
  page,
}) => {
  await installCompetitionApi(page, { problemBodies: { B02: wideTable } });
  for (const width of [375, 768, 1100, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/problems/B02");
    await expect(page.locator(".markdown table.is-on-grid")).toBeVisible();
    await page.evaluate(() => document.fonts.ready);
    const lines = await page
      .locator(".markdown td")
      .nth(1)
      .evaluate((cell) => {
        const range = document.createRange();
        range.selectNodeContents(cell);
        return new Set(
          [...range.getClientRects()].map((rect) => Math.round(rect.top)),
        ).size;
      });
    expect(lines, `${width}px`).toBe(1);
    // ページ自体は横にはみ出さない。
    expect(
      await page.evaluate(
        () =>
          document.documentElement.scrollWidth -
          document.documentElement.clientWidth,
      ),
    ).toBeLessThanOrEqual(0);
  }
  await page.setViewportSize({ width: 375, height: 900 });
  await expect(page.locator(".markdown-table")).toHaveAttribute(
    "tabindex",
    "0",
  );
});

test("ハイコントラスト表示でも表の罫線が残る", async ({ page }) => {
  await page.emulateMedia({ forcedColors: "active" });
  await installCompetitionApi(page, { problemBodies: { B02: wideTable } });
  await page.goto("/problems/B02");
  await expect(page.locator(".markdown td").first()).toHaveCSS(
    "border-bottom-width",
    "1px",
  );
});
