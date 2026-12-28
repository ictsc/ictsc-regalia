# AGENTS

ICTSC スコアサーバの画面を、`DESIGN.md` のとおりに素の HTML と CSS で作る。見た目の正本は `DESIGN.md`。この文書と食い違ったら `DESIGN.md` に従う。

## 渡されるもの

- `DESIGN.md`: 決まり、変数、部品と画面の骨組み。付録A に CSS とスクリプトとアイコン、付録B に検算の表。
- `ictsc2026-logo-light.svg`、`ictsc2026-logo-dark.svg`、`favicon.png`。
- 画面に載せる文言。

## 読む順番

1. `DESIGN.md` の 1–7章と 11–13章を最初から最後まで読む。
2. 作る画面の節（9章か 10章）を読む。Markdown の本文がある画面なら 8章も読む。
3. 付録A と付録B は読まない。あるクラスの宣言を知りたいときは、取り出した `design.css` を検索する。値を付録B に合わせて手で動かさない。

## 作る手順

1. 名前の付いた枠をファイルに取り出す。手で写さない。順番を変えない。値を丸めない。

   ```sh
   awk '/^```[a-z]+ [^ ]+$/ {f=$2; next} /^```$/ {f=""} f {print > f}' DESIGN.md AGENTS.md
   ```

   `design.css`、`theme.js`、`design.js`、`icons.html`、`check.mjs` ができる。
2. 7.1 の形でページを始める。`theme.js`、5章の書体の2本、`design.css`、本文、`design.js` の順を変えない。数式や Mermaid のあるページだけ、8.5 の読み込みを `design.css` と `design.js` より前に足す。
3. ページの枠（7章）を置き、その中に画面の節の骨組みを写して、文言を入れる。
   - クラス名、入れ子、要素の種類（`table`、`details`、`dl`、`button`）を変えない。`div` で組み直さない。
   - 文字とタグが隣り合う所（`再提出まで<b>32</b>分` など）に、骨組みにない空白と改行を入れない。骨組みの字下げと、タグとタグの間の改行は残してよい。
   - コメントに条件があるものは、文言に合わせて置くか消す。`…` は同じ形をくり返すか、別の節の骨組みを入れる。
   - 読み上げ用の文言は `visually-hidden` に、閉じたメニューとホバーで出る吹き出しの文言は骨組みの場所に、どれも省かず入れる。文言の並びになくても骨組みにあるもの（モバイルメニュー、4列用の短い見出し「状態」など）は、骨組みどおりに入れる。
   - 明暗のボタンの文字は文言どおりに HTML へ書く。`theme.js` は文字を変えない（6.4）。
   - `▾ × ◆ ↻` などの記号は CSS が出す（6.3）。HTML に書かない。アイコンは `icons.html` から写す（7.12）。
4. CSS を書き足すのは、新しい部品のときだけ。合わないときは、骨組みの写し間違いを先に疑う。

## 新しい部品や画面を作るとき

前の段で決まるなら、後の段の値を足さない。

1. 7章、9章、10章に使える部品がないか探す。あればそのまま使う。
2. 横: 何列目から何列ぶんか。8列と4列も同時に決める。
3. 縦: 高さを 8 の倍数にし、「16 + 行24 + 15 + 線1」のように内訳をコメントに書く。ボタンと欄は 32 / 40 / 48 / 56。
4. 文字: 5種類の大きさと、書体の3つの変数から選ぶ。差は太さと位置で付ける。
5. 線: 表と一覧は `--table-rule`、節の始まりは `--ink`。囲む前に、余白だけで分けられないか試す。
6. 状態: 6.2 の表に従う。赤を使うなら、言葉、記号、太さ、下線のどれかを添える。
7. CSS は別のファイル（`extra.css`）に書き、`design.css` の後で読む。骨組みと CSS を報告に載せる。
8. `DESIGN.md` 13章の「決まりがない」に当たるものは作らず、使う人に聞く。

## してはいけないこと

- リセット CSS、CSS フレームワーク、アイコン集、書体の追加の太さを入れない。
- 取り出した `design.css`、`design.js`、`theme.js` を書き換えない。検査に合わせて値を動かさない。
- 3章にない色と変数、5種類にない文字の大きさ、影、角丸、灰色の地、グラデーションを足さない。色だけで状態を分けない。ホバーで色だけを変えない。
- 12章にある外れ方は、既にある画面では付録A のとおりに描く（直さない）。新しい部品では使わない。
- `position: absolute` や負の余白で、検算の値に合わせない。
- 文言を変えない、足さない、訳さない。渡された文言にないが骨組みにあるもの（モバイルメニューのチーム名など）は、足すのでなく骨組みとして入れる。
- `DESIGN.md` にない見た目を発明しない。「新しい部品や画面を作るとき」の段で決めて、報告に書く。13章にあることを、確かめたことのように扱わない。

## 確かめ方

1. 作った画面を全部、検査に通す。名前は付録B の表の左上、行き先はファイルか URL。

   ```sh
   npm install playwright && npx playwright install chromium
   node check.mjs contestant-problems=problems.html admin-overview=http://localhost:3001/admin/
   ```

   全部が `ok` になるまで直す。下がまとめて同じだけずれていたら、その上にある最初のずれを直す。横だけなら書体と列、縦だけなら `p` の余白と骨組みの抜けを疑う。`filter-open` と `menu-open` の表は、その `<details>` に `open` を付けたページだけを通す。`submission-diff` は、4行目を選んでコメントの欄を開いた形で作る。`rail-hover` は静止した HTML では作れないので、3件目の問題のリンクにフォーカスを当てて 2 の手順で測るか、検査から外して報告に書く。検査は明るい表示（`data-theme="light"`）で行う。
2. Playwright が使えないときは、ブラウザの表示領域を 1440×900、900×900、375×900（運営は 1440 と 375）にし、`check.mjs` の `inspect` をコンソールに貼って `inspect()` を実行する。`texts` と `boxes` の `[x, y, 幅, 高さ]` を付録B と比べる（±2px）。`faults` は空になる。
3. ブラウザも使えないときは、1章の式と各部品の「位置」で座標を計算し、付録B と比べる。測っていないことを報告に書く。
4. `ok` が言うのは、付録B の文字と箱が ±2px にあり、色が 3章にあり、角丸と影がなく、数字だけの文字が `--mono` であることだけ。次は目で見る。
   - 文字の太さ、線の有無、赤の使い場所が 6章のとおりか。同じ行の文字の下端が揃っているか。
   - `data-theme="dark"` で、位置が動かず、色だけが変わるか。
   - 幅を 1440 → 1200 → 900 → 700 → 375 と変え、11章のとおりに変わり、ページが横にはみ出さないか。
   - リンク、ボタン、行にホバーすると下線が出て、Tab で枠が見えるか。

## 報告

作った画面、検査の結果（何か所中何か所）、`DESIGN.md` になくて自分で決めたこと（新しい部品は骨組みと CSS）、合わなかった所とその差（px）。

```js check.mjs
// node check.mjs contestant-problems=problems.html admin-overview=http://localhost:3001/admin/ …
import { readFileSync } from "node:fs";
import { pathToFileURL } from "node:url";
import { chromium } from "playwright";

const tables = {};  // 付録B の表。左上が「<サイト>-<画面>」、その右が画面幅
for (const block of readFileSync("DESIGN.md", "utf8").split(/\n\n+/)) {
  if (!/^\| (contestant|admin)-/.test(block)) continue;
  const [head, , ...rows] = block.trim().split("\n").map((line) => line.split("|").slice(1, -1).map((s) => s.trim()));
  tables[head[0]] = { widths: head.slice(1), rows };
}

const inspect = () => {
  const texts = [], boxes = [], faults = new Set();
  const place = (r) => [r.x, r.y + scrollY, r.width, r.height].map((n) => Math.round(n * 10) / 10);
  const probe = document.body.appendChild(document.createElement("i"));
  const names = `--paper --ink --line --line-light --accent --accent-interactive --accent-interactive-text
    --accent-surface --inverse --disabled --disabled-hover --preview-background --preview-foreground`;
  const colors = new Set(["rgb(255, 255, 255)", ...names.split(/\s+/).map((name) => {
    probe.style.color = `var(${name})`;
    return getComputedStyle(probe).color;
  })]);
  probe.remove();
  const ownColors = `.shiki, .mermaid-diagram, .team-badge, .rail-stage-label, .code-copy, .attachment-download, .answer-attachment-remove,
    .grading-diff-hunk, .grading-diff-omitted, .is-removed, .is-selected, [type=checkbox], [type=file]`;
  const offGrid = `.markdown, .notification-dot, .mobile-menu summary, .team-badge, .column-filter-menu, .grading-panes, .ranking-wave`;
  for (const e of document.body.querySelectorAll("*")) {
    const s = getComputedStyle(e), box = place(e.getBoundingClientRect()), closed = e.closest("details:not([open])");
    if (!box[2] || !box[3] || s.visibility === "hidden" || e.closest(".visually-hidden, .katex, svg *")) continue;
    if (closed && closed !== e && !e.closest("summary")) continue;
    const name = e.className || e.tagName, words = [...e.childNodes].filter((n) => n.nodeType === 3 && n.data.trim());
    if (words.length) {
      const range = document.createRange();
      range.selectNodeContents(words[0]);
      texts.push({ t: words.map((n) => n.data.trim()).join(" "), box: place(range.getBoundingClientRect()) });
      const five = ["12px", "16px", "20px", "32px", "48px"].includes(s.fontSize);
      if (!five && !e.closest(".markdown, code")) faults.add(`5種類にない文字の大きさ ${s.fontSize}: ${name}`);
      const bare = /^[\d\s,.:/+−-]*\d[\d\s,.:/+−-]*$/.test(texts.at(-1).t) && !s.fontFamily.includes("Mono");
      if (bare && !e.closest(".markdown, option")) faults.add(`数字が --mono でない「${texts.at(-1).t}」: ${name}`);
    }
    const sides = ["Top", "Right", "Bottom", "Left"].filter((side) => parseFloat(s[`border${side}Width`]));
    const filled = !s.backgroundColor.endsWith(", 0)");
    if (sides.length || filled) boxes.push({ name, box });
    if (!e.closest(ownColors)) {
      const used = [words.length && s.color, filled && s.backgroundColor, ...sides.map((side) => s[`border${side}Color`])];
      for (const color of used) if (color && !colors.has(color)) faults.add(`3章にない色 ${color}: ${name}`);
    }
    const round = parseFloat(s.borderTopLeftRadius) && !e.matches(".notification-dot, .ranking-wave i, [type=checkbox]");
    if (round || /\) [\d.-]+px [\d.-]+px [1-9]/.test(s.boxShadow)) faults.add(`角丸か、ぼけた影: ${name}`);
    const lined = filled || sides.includes("Top") || sides.includes("Bottom");
    const off = [box[1], box[1] + box[3]].some((y) => Math.abs(y / 8 - Math.round(y / 8)) > 0.07);
    if (lined && off && !e.closest(offGrid)) faults.add(`8px の刻みにない箱 y=${box[1]} 高さ ${box[3]}: ${name}`);
  }
  if (document.documentElement.scrollWidth > innerWidth) faults.add("ページが横にはみ出している");
  const loaded = [...document.fonts].filter((f) => f.status === "loaded").map((f) => f.family.replaceAll('"', ""));
  for (const family of ["IBM Plex Sans JP", "Zen Kaku Gothic New"])
    if (!loaded.includes(family)) faults.add(`読み込まれていない書体 ${family}`);
  return { texts, boxes, faults: [...faults], height: document.documentElement.scrollHeight };
};

const browser = await chromium.launch();
for (const [name, target] of process.argv.slice(2).map((arg) => arg.split(/=(.*)/s))) {
  if (!tables[name]) throw new Error(`付録B に「${name}」の表がない。あるのは: ${Object.keys(tables).join(" ")}`);
  const { widths, rows } = tables[name];
  for (const [column, width] of widths.entries()) {
    const page = await browser.newPage({ viewport: { width: Number(width), height: 900 } });
    const url = /^https?:/.test(target) ? target : pathToFileURL(target).href;
    await page.goto(url, { waitUntil: "networkidle" });
    await page.waitForTimeout(500);
    const { texts, boxes, faults, height } = await page.evaluate(inspect);
    let good = 0, all = 0;
    for (const [label, ...cells] of rows) {
      const want = cells[column].match(/-?[\d.]+/g)?.map(Number);  // 「–」は、その幅では出ない
      if (!want) continue;
      all += 1;
      const short = label.replace(/（[^（]*）$/, "");
      const named = ({ t }) => t === label || t === short || (short.endsWith("…") && t.startsWith(short.slice(0, -1)));
      const pool = label === "ページの高さ" ? [{ box: [height] }] : label.startsWith("□") ? boxes : texts.filter(named);
      const gap = ({ box }) => Math.max(...want.map((value, i) => Math.abs(value - box[i])));
      const [near] = pool.filter((one) => !one.used).sort((a, b) => gap(a) - gap(b));
      if (near && gap(near) <= 2) { near.used = true; good += 1; continue; }
      faults.push(`${label}: 正しくは ${cells[column]}、いまは ${near?.box.join(", ") ?? "見つからない"}`);
    }
    const list = faults.length ? `\n  ${faults.join("\n  ")}` : " ok";
    console.log(`${name} ${width}: ${good}/${all}${list}`);
    await page.close();
  }
}
await browser.close();
```
