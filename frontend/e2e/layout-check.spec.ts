import { expect, test } from "@playwright/test";
import { defineLayout, inspectLayout } from "../packages/layout-check/src";

// 検査そのものの検査。寸法もマークアップも、わざとスコアサーバと変えてある。
const layout = defineLayout({
  module: 7,
  columns: { container: "main", count: { 0: 3 }, gutter: { 0: 21 } },
  typeSizes: [14],
  typeSizesIn: { code: [13] },
  onColumns: [{ selector: ".lead", from: 0 }],
  rows: [{ row: ".row", cells: [".a", ".b"], centeredFrom: 0 }],
  mayCut: [".short"],
  ignore: ["svg"],
});

const page = (body: string) => `<!doctype html><style>
  * { box-sizing: border-box; margin: 0 }
  body { font: 14px/28px sans-serif; background: #fff }
  main { width: 672px; padding: 0 }
  .box { height: 28px; border: 1px solid #000 }
  .row { display: flex; gap: 21px }
</style><main>${body}</main>`;

const good = `
  <div class="box">text <code style="font-size:13px;line-height:0">code</code></div>
  <p class="lead" style="margin-left:231px">second column</p>
  <div class="row"><span class="a">a</span><span class="b">b</span></div>
  <p class="short" style="width:42px;overflow:hidden;white-space:nowrap">a long line of text</p>`;

test("決まりを守ったページでは何も報告しない", async ({ page: view }) => {
  await view.setContent(page(good));
  expect(await inspectLayout(view, layout)).toEqual([]);
});

for (const [rule, body] of [
  ["edge", `<div class="box" style="height:30px"></div>`],
  // 影やグラデーションで引いた罫線も見る。
  ["edge", `<p style="height:30px;box-shadow:inset 0 -1px #000">shadow</p>`],
  [
    "edge",
    `<p style="height:28px;background:linear-gradient(#000,#000) left 0 bottom 4px/100% 1px no-repeat">line</p>`,
  ],
  ["column", `<p class="lead" style="margin-left:240px">off</p>`],
  [
    "baseline",
    `<div class="row"><span class="a">a</span><span class="b" style="position:relative;top:3px">b</span></div>`,
  ],
  [
    "center",
    `<div class="row" style="height:42px"><span class="a">a</span><span class="b">b</span></div>`,
  ],
  [
    "overlap",
    `<div class="row"><span class="a">aaaaaaaa</span><span class="b" style="margin-left:-60px">b</span></div>`,
  ],
  ["type-size", `<p style="font-size:15px">fifteen</p>`],
  [
    "cut",
    `<p style="width:42px;overflow:hidden;white-space:nowrap">a long line of text</p>`,
  ],
  ["spill", `<div style="width:3000px;height:28px"></div>`],
] as const)
  test(`${rule} の違反を1つだけ報告する: ${body.slice(0, 60)}`, async ({
    page: view,
  }) => {
    await view.setContent(page(good + body));
    const found = await inspectLayout(view, layout);
    expect(found.map((finding) => finding.rule)).toEqual([rule]);
  });
