# ICTSC スコアサーバ デザイン仕様

参加者サイト（12画面）と運営サイト（11画面とログイン前）の見た目の正本。この文書、次の3つのファイル、画面の文言だけで、同じ画面を素の HTML と CSS で作れるように書いてある。

- 一緒に渡されるファイル: 参加者サイトのロゴ `ictsc2026-logo-light.svg`（黒。明るい表示用）と `ictsc2026-logo-dark.svg`（白。暗い表示用）。どちらも 1960×524。`favicon.png`（256×256。`<link rel="icon">` で読む）。

1–7章と 11–13章は必ず読む。8章は本文のある画面、9・10章は作る画面の節だけ。付録A（CSS、スクリプト、アイコン）と付録B（検算の表）は読まず、機械で取り出す（AGENTS.md）。

## 1. 読み方と測り方

- 寸法は CSS の px。座標はページの左上が原点。「箱」は枠線まで含む矩形。
- `16/24 600` は「文字 16px・行の高さ 24px・太さ 600」。書体を書いていなければ `--sans-id`。
- 「列」はグリッドの列、「列線」は列の左端、「間」は列と列の間、「節」は見出しの付いたまとまり、「線」は1pxの罫線。
- 「8列」は幅 761–1000px、「4列」は 760px 以下のこと。
- 各節に書くのは、列、順番、縦の内訳、位置、状態。細かい宣言は付録A の CSS にある。食い違ったら CSS が正しい。
- 位置は高さ 900px の画面での値。暗い表示で変わるのは色だけ。
- 保証するのは静止した見た目。開閉、切り替え、つまみの動作は、書いてあるとおりに自分で付ける（付録A のスクリプトは本文の組版と、明暗の読み込みだけ）。

**文字の位置。** 「字の箱」は文字を `Range` で囲んだ矩形で、行の箱とは高さが違う。行の上端を T、行の高さを L、字の箱の高さを H とすると、字の箱の上端は `T + (L − H) / 2` になる。

| 1行の H | 12px | 14px | 16px | 18px | 20px | 24px | 32px | 48px |
|---|---|---|---|---|---|---|---|---|
| `--sans-id` | 18 | | 24 | 27 | 30 | 36 | 48 | |
| `--mono` | 15 | 18 | 20 | | 25 | | | 62 |
| `--sans-read` | 17 | | 24 | | | | | |

例: 題（32px、行 40）の行が y=96 から始まれば、字の箱は 96 + (40 − 48) / 2 = 92 から。

**「ID +14」** は、部品の上端から字の箱の上端までが 14px という意味。箱の位置には「箱」と付ける。大きさの違う字の下端を揃えた行は式から 2px ほど動くので、測った値を書いてある。

## 2. 決まり

新しい画面も、この決まりで作る。実物が決まりに合わない所は 12章に集めた。手本にしない。

1. **縦は 8px の刻み。** 余白、間隔、箱の高さは 8 の倍数。小さい部品の中だけ 4 と 12 を使う。枠線は高さに含める（48 = 枠1 + 11 + 行24 + 11 + 枠1）。
2. **行送りは 24px、本文だけ 32px。** 単独の注記は 16px。
3. **横は 12列。** 8列、4列にも割り付ける。欄は列線から始め、欄と欄は間だけで分ける。縦の線で区切らない。
4. **文字は5種類。** 12 / 16 / 20 / 32 / 48px。差は、まず太さと位置で付け、大きさは最後に使う。
5. **色は白、黒、赤。** 赤は「いま見る所」だけ。補足の文字を薄い色にしない。小ささと太さで区別する。
6. **色だけで意味を分けない。** 赤いものには、言葉、記号、太さ、下線のどれかを必ず添える。
7. **ホバーは下線。** 面の色を変えるのは、ボタンと、開いたメニューの項目だけ。現在地は太字と 2px の下線。
8. **線は 1px で、少なく。** どのページの表も同じ太さと色（`--table-rule`）で、行の下に1本。
9. **面を作らない。** 角を丸めない。影を付けない。灰色の地を敷かない。グラデーションを使わない。
10. **数字は `--mono`。** 見出しと UI は `--sans-id`、本文は `--sans-read`。例外は、問題番号（A01）と、単位や名前の付いた文の中の数字（1 件、3,000 文字、12位、今回の回答 #1、絞り込みの「0点」）で、`--sans-id` のまま。得点の値、日時、残りと経過の時間、再展開の回数は、文の中でも `--mono`。
11. **同じ行の文字は下端を揃え、その行を箱の中央に置く。** 小さい字や別の書体は行の高さを 16 か 0 にして、行を押し広げない。
12. **問題名は必ず1行。** 入らない分は「…」で切る。切るのはここと問題ナビの題だけで、ほかの文字は折り返す。カテゴリは半角16字、問題名は半角40字（全角は2と数える）までしか来ない。
13. **図は「列数x行数」の枠に収め、上下にだけ線を引く。**
14. **本文は右端を揃える。** 字間が 0.2em を超えて広がる行を含む段落だけ左揃えにする。
15. **ヘッダーは 48px。** 16px の行（ラベル）と 24px の行（数字）の2段で、上下に 4px ずつ残す。時計だけは、残り時間を 32px の1行（高さ 40）にする。
16. **文字の選択色はテーマの赤。**

## 3. 変数

色と、くり返し使う寸法の値はここにしかない。名前は実装と同じ。

```css design.css
:root {
  /* 色 */
  --paper: #ffffff;                    /* 地 */
  --ink: #1d1d1d;                      /* 文字、枠 */
  --line: #1d1d1d;                     /* 運営の節の始まりの線。明暗とも --ink と同じ */
  --line-light: #1d1d1d;               /* 表と一覧の線、運営の入力欄の枠 */
  --accent: #e40046;                   /* 赤い文字と線 */
  --accent-interactive: #e40046;       /* 赤い面。明暗とも --accent と同じ */
  --accent-interactive-text: #ffffff;  /* 赤い面の上の文字 */
  --accent-surface: #e40046;           /* 取り消せない操作の主ボタン。暗い表示でも明るくしない */
  --inverse: #1d1d1d;                  /* 黒い面: 主ボタン、開いたメニュー。上の文字は明暗とも #ffffff */
  --disabled: #6f6f6f;                 /* 受付を終えた問題 */
  --disabled-hover: #1d1d1d;           /* その行にホバーしたとき */
  --preview-background: #1d1d1d;       /* 問題ナビの吹き出し */
  --preview-foreground: #ffffff;
  /* 書体 */
  --sans-id: "IBM Plex Sans JP", "Zen Kaku Gothic New", sans-serif;  /* 見出しと UI */
  --sans-read: "Noto Sans JP", sans-serif;                           /* 本文 */
  --mono: "IBM Plex Mono", monospace;                                /* 数字とコード */
  /* 文字の大きさと、行の高さ */
  --type-caption: 12px;  --leading-caption: 16px;
  --type-body: 16px;     --leading-body: 24px;  --leading-reading: 32px;  /* reading は本文だけ */
  --type-lead: 20px;     --leading-lead: 32px;
  --type-title: 32px;    --leading-title: 40px;
  --type-display: 48px;  --leading-display: 48px;
  /* 横 */
  --page-max-width: 1480px;            /* 参加者サイト。左右の余白を含む */
  --admin-max-width: 1920px;           /* 運営サイト。同じ */
  --page-gutter: 32px;                 /* ページの左右の余白 */
  --grid-columns: 12;
  --grid-gutter: 24px;                 /* 列と列の間 */
  /* 縦と線 */
  --header-height: 48px;
  --table-header-height: 48px;         /* 問題一覧と順位表の見出し行 */
  --table-row-height: 56px;            /* 問題一覧と順位表の行 */
  --table-rule: 1px solid var(--line-light);
}
@media (max-width: 1000px) { :root { --grid-columns: 8; } }
@media (max-width: 760px) { :root { --grid-columns: 4; --grid-gutter: 16px; --page-gutter: 16px; } }
:root, main {  /* main でも宣言するので、運営の本文では 10列で割った値になる */
  --col: calc((100cqw - (var(--grid-columns) - 1) * var(--grid-gutter)) / var(--grid-columns));
  --span-2: calc(2 * var(--col) + var(--grid-gutter));      --span-3: calc(3 * var(--col) + 2 * var(--grid-gutter));
  --span-4: calc(4 * var(--col) + 3 * var(--grid-gutter));  --span-5: calc(5 * var(--col) + 4 * var(--grid-gutter));
  --span-6: calc(6 * var(--col) + 5 * var(--grid-gutter));  --span-8: calc(8 * var(--col) + 7 * var(--grid-gutter));
}
:root[data-theme="dark"] {
  --paper: #121212;
  --ink: #ffffff;
  --line: #ffffff;
  --line-light: #4a4a4a;
  --accent: #ff5c8a;
  --accent-interactive: #ff5c8a;
  --accent-interactive-text: #1d1d1d;
  --inverse: #1e1e1e;
  --disabled: #b3b3b3;
  --disabled-hover: #ffffff;
  --preview-background: #ffffff;
  --preview-foreground: #1d1d1d;
}
```

- 黒い面の上の白 `#ffffff` と、ボタンの高さ（7.7）には変数がない。
- `--col` は1列の幅、`--span-n` は n列ぶんの幅（あいだの間を含む）。`main` の内側の幅から決まるので、`main` の外では使えない。
- 運営の本文はページの10列ぶんなので、`--grid-columns` もそこでは 10（1000px 以下は 8 と 4）。`--span-n` はページの列に合い、1440 で `--span-2` は 209.3、`--span-5` は 559.3。

## 4. グリッドと線

### 4.1 横

| 画面幅 | 列数 | 間 | 左右の余白 | 1列 | 列線 | 右端 |
|---|---|---|---|---|---|---|
| 1440 | 12 | 24 | 32 | 92.67 | 32 / 148.7 / 265.3 / 382 / 498.7 / 615.3 / 732 / 848.7 / 965.3 / 1082 / 1198.7 / 1315.3 | 1408 |
| 900 | 8 | 24 | 32 | 83.5 | 32 / 139.5 / 247 / 354.5 / 462 / 569.5 / 677 / 784.5 | 868 |
| 375 | 4 | 16 | 16 | 73.75 | 16 / 105.8 / 195.5 / 285.3 | 359 |

- 参加者サイトは 1480px で止めて中央に置く。運営サイトは左に寄せて 1920px で止める。
- 列に載せる行は `display: grid; grid-template-columns: repeat(var(--grid-columns), minmax(0, 1fr)); column-gap: var(--grid-gutter)`。
- 列線から始めなくてよいのは、枠のある部品の中の文字（枠から 12・16・24px 内側）、同じ行で前の文字に続く文字、右揃えの数字とボタン、4列の問題一覧の見出し行（3等分）だけ。

### 4.2 縦

- ヘッダー 48 の下に 48 空けて題の行 40（y=96–136）、その 32 下から中身（y=168）。4列では 32・40・24 で、題は y=80–120、中身は y=144 から。大会案内（9.6–9.8）は、切り替えの 48 だけ下がる。
- 中身の終わりから 96 空けて、高さ 64 のフッター。左は競技システム REGALIA（画面の説明）、右は大会名の ICTSC 2026。中身が短いページでは画面の下端に置く（貼り付けない）。運営にはフッターがなく、最後が節なら、その下の余白 48（650px 以下は 40）に 96（1000px 以下は 64）を足して終わる。
- よく使う間隔: 見出しと中身 16、部品と部品 16 か 24、節と節 48、一覧のまとまりどうし 64。12 と 4 は部品の中だけ。

### 4.3 線

| 線 | 色 |
|---|---|
| 表、一覧、問題ナビ、本文の表と図、区切り線、通知の設定の上下、「アカウント」の上 | `--line-light` |
| 節の始まり（運営の節、チーム）、件数の札の上、ログイン前と運営のヘッダーの下 | `--line` か `--ink`（同じ値） |
| 部品の枠: ボタン、参加者の入力欄、コード、囲み | `--ink` |
| 部品の枠: 運営の入力欄、`select`、札、3枚組、行コメントの欄、添付の一覧と中身、確認の窓 | `--line-light` |
| 取り消せない操作の節の始まり（2px） | `--accent` |

- 明るい表示ではどれも同じ黒。暗い表示では `--line-light` だけが灰色になる。
- 線は箱の内側の 1px に引く。表のセルの線は枠線でなく `box-shadow` で引く。枠線だと行が 41px になる。

## 5. 書体

`<html lang="ja">` とし、`<head>` に次の2本をこのまま入れる。`lang` を落とすと、`--mono` の中の日本語の字幅が変わる。

```html
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Sans+JP:wght@400;500;600;700&amp;text=%20!%22%23%24%25%26'()*%2B%2C-.%2F0123456789%3A%3B%3C%3D%3E%3F%40ABCDEFGHIJKLMNOPQRSTUVWXYZ%5B%5C%5D%5E_%60abcdefghijklmnopqrstuvwxyz%7B%7C%7D~&amp;display=swap">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500&amp;family=Noto+Sans+JP:wght@400;500;600;700&amp;family=Zen+Kaku+Gothic+New:wght@500;700&amp;display=swap">
```

| 変数 | 欧文と半角 | 日本語 | 使う所 |
|---|---|---|---|
| `--sans-id` | IBM Plex Sans JP | Zen Kaku Gothic New | 見出し、メニュー、ボタン、表、説明文。指定がない文字はすべてこれ |
| `--sans-read` | Noto Sans JP | Noto Sans JP | 8章の本文、フォームの記述欄、問題ナビの吹き出し |
| `--mono` | IBM Plex Mono | ブラウザの等幅 | 得点、順位、日時、時計、ID、コミット、コード、フッター、「運営メニュー」の見出し |

- 1本目の `text=` は半角95字だけを読み込む指定。外すと日本語まで Plex になる。
- Zen は 500 と 700 だけなので、日本語は 400 が 500 の、600 と 800 が 700 の字形になる。Plex Mono は 400 と 500 だけで、600 と 700 はブラウザが太らせる。**足りない太さを読み込み足さない。**

行の高さ: 12px は 24（単独の注記は 16）、16px は 24（本文は 32）、20px は 32（行の中と運営の節の見出しは 24）、32px は 40（ページの題。1ページに1つ、字間 −0.04em）、48px は 48（運営の「概要」の件数）。

太さは 400（文）、500（ラベルと数字）、600（ボタン、メニュー、小見出し）、700（題、現在地、自チーム、待ち）、800（問題一覧の問題名）。

**リセット CSS を使わない。** 次のものはブラウザの既定のまま使っていて、消すと位置がずれる。

- `p` の上下の余白 16px。隣の余白とは大きいほうに重なる。
- `button` の内側の余白 `1px 6px`。大きさを決めていないボタンはこれを使う。
- `summary` の三角、`ol` の番号、チェックボックスの形と余白、`select` の矢印、日付欄の部品、`input` の薄い灰色の見本文字。

## 6. 状態と色

### 6.1 赤の使い方

赤を使う所と、色のほかに添える印: ヘッダーの自チーム（20px と 700）、順位表の自チームの行（赤い面。「◆ 自チーム」と大きさ）、待ち（言葉と 700）、未読の点（読み上げ用の文）、絞り込みの ▾ と解除の ×（記号）、エラーの枠と文字（エラー文）、開催中（言葉と行の 700）、本文のリンク（下線）、運営の進行中の札・件数への案内・提出からの分数（言葉）、取り消せない操作の節（見出しと 2px の線）、残り20分未満の時計（残りを赤い面にして 700）、問題ナビの日の札（12% の薄い赤の面に `--ink` の字。言葉）、採点の行番号（押せる数字）、差分の減った行と選んだ行（薄い赤の面。「−」と左の線。10.5）。

採点中と提出済みは知らせるだけなので `--ink`。受付を終えた問題は `--disabled` にし、「受付時間外」「回答終了」を添える。

### 6.2 状態

| 状態 | 見た目 |
|---|---|
| ホバー: 文字だけのリンクやボタン | 赤と下線。はじめから下線があるもの（表の中、お知らせの題、本文）は変えない |
| ホバー: 行や札がまるごとリンク | 中の題だけを赤と下線にする。行の面は塗らない |
| ホバー: 枠や面のあるボタン | 主ボタンは赤い面、副ボタンは黒い面にして、下線を足す |
| ホバー: 絵だけのボタン | 透明だった枠を出すか、面を反転する |
| 現在地、効いている絞り込み | 太さ 700 と 2px の下線 |
| キーボードの枠 | 赤い 2px の線を外側 3px に。行、メニュー、見出しのように隣と接するものは内側 2px に。記述欄と提出ボタンは線を 3px に。部品ごとの細かい値は付録A |
| 使えないボタン | 不透明度 0.45 |
| 受付を終えた問題 | 文字を `--disabled` に。問題一覧の行は、ホバーで `--disabled-hover` に戻す |

下線は文字の下 4px。12px の文字が並ぶ所とヘッダーは 3px。

### 6.3 CSS が出す記号

画面の文言に含まれないので、HTML には書かない。

- 絞り込みの見出しの右の ▾（開くと ▴。赤）、「絞り込みを解除」の左の ×（赤）、「受付時間外」の左の ×
- 「自チーム」の左の ◆、「環境をリセット」の右端の ↻、問題の情報の行の短い縦線
- 4列の順位表の数字の前の「順位」「得点」、4列の提出履歴の得点の前の「得点」

### 6.4 明暗

`<html data-theme="light">` か `"dark"`。変わるのは 3章の色とロゴの画像だけ。選んだ値は `localStorage` の `ictsc/theme`（`light` か `dark`。OS に従うときは消す）に置く。`theme.js` は描く前にこれを読んで `data-theme` を決めるだけで、ボタンの文字は変えない。文字は HTML に書く: 値がなければ「テーマ: 自動」、`light` なら「テーマ: ライト」、`dark` なら「テーマ: ダーク」。文言が「テーマ: ライト」の画面は `light` に固定した状態。押すたびに「自動 → いまと逆に固定 → 自動」と変える。`title` と `aria-label` には現在の状態と押したときの動作を書く（「現在はOS設定のライトテーマです。押すとダークテーマに切り替えます」）。このボタンはログイン前と運営のヘッダーに置く。参加者のヘッダーでは、設定の面で「自動」「明るい」「暗い」を選ぶ。

## 7. ページの枠と共通の部品

骨組みのクラス名、入れ子、要素の種類は、そのまま写す。`…` は文言か、別の節の骨組みが入る所。`<a>` には行き先の `href` を付ける（骨組みでは省いた。下の一覧）。「位置」は部品の上端からの値なので、部品の上端に足して使う。

- 骨組みの字下げと、タグとタグの間の改行は残してよい。入れてはいけないのは、文字とタグが隣り合う所（`再提出まで<b>32</b>分`、`1,230<em> / 2,450</em>`）の空白と改行。
- `detail-page` や `admin-login` のように見た目に効かないクラスも、実装と揃えるために残してある。
- 重なりの順（`z-index`）: つまみ 3、入力のヒントと問題ナビ 5（ホバー中の1件 20）、下書きの吹き出し 30、絞り込みの解除 40、絞り込みのメニュー 50、モバイルメニュー 60、お知らせと設定の面 70、デモの順位メニュー 90。窓と画像の拡大は `<dialog>`。
- 行き先（参加者）: ロゴ `/problems`、メニューは `/problems` `/activity` `/ranking` `/guide`、お知らせの面から `/announces`、設定の面から `/profile`、時計 `/guide`、問題 `/problems/<ID>`、「回答 #n を見る」`/problems/<ID>?answer=<n>#selected-answer`、お知らせ `/announces/<slug>`、ログイン `/api/v1/auth/discord?next=%2F`。
- 行き先（運営。どれも `/admin` の下）: ロゴ `/`、メニューと件数の札は 10.1 の画面、チーム名 `/teams/<番号>`、問題 `/content/problems/<ID>`、お知らせ `/content/announcements/<slug>`、採点の札は採点の詳細、ログイン `/api/v1/admin/auth/discord?next=%2Fadmin%2F`。

### 7.1 組み立て

```html
<!doctype html>
<html lang="ja" data-theme="light">
<head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>…</title>
  <link rel="icon" href="favicon.png"><script src="theme.js"></script>
  <!-- ここに 5章の書体の2本 -->
  <link rel="stylesheet" href="design.css"></head>
<body>  <!-- 参加者。問題の詳細だけ class="detail-page"。運営は <div> の代わりに 7.6 -->
  <div class="site-frame">  <!-- 運営には class を付けない -->
    <header class="competition-header">…</header>  <!-- 7.2。ログイン前は 7.3 -->
    <main>…</main>  <!-- プロフィール、ルール、チーム、ログイン、参加登録は class="workspace" -->
    <footer class="site-footer"><span>競技システム REGALIA</span><span>ICTSC 2026</span></footer>
  </div>
  <script src="design.js"></script>
</body></html>
```

### 7.2 参加者のヘッダー

```html
<header class="competition-header">
  <a class="brand" href="/problems" aria-label="ICTSC 2026 REGALIA ホーム"><span class="brand-logo" aria-hidden="true">
    <img class="brand-logo-image brand-logo-for-light" src="ictsc2026-logo-light.svg" alt="" width="1960" height="524">
    <img class="brand-logo-image brand-logo-for-dark" src="ictsc2026-logo-dark.svg" alt="" width="1960" height="524"></span></a>
  <div class="header-performance">
    <div class="header-ranking"><small class="header-ranking-label">順位</small><span class="header-neighbors">
      <span><small>1位</small><b>2,130</b></span> <span><small>11位</small><b>1,290</b></span>
      <span class="is-team"><small>12位</small><b>1,230<em> / 2,450</em></b></span> <span><small>13位</small><b>1,180</b></span></span></div>
     <!-- 同率のときだけ、自チームの次に <span class="is-tie"><small>同率チームあり</small><b>2チーム同率</b></span> -->
    <nav class="header-account">
      <a class="header-nav-primary" aria-current="page">問題一覧</a> <a class="header-nav-primary">提出履歴</a> <a class="header-nav-primary">順位表</a>
      <a class="header-nav-secondary">大会案内</a>
    </nav>
  </div>
  <a class="competition-clock" aria-label="本日の残り時間 2:13:48、〜17:00（スケジュールを見る）">
    <span class="clock-name">本日の<wbr>残り時間</span> <time class="clock-left">2:13</time>
    <span class="clock-side"><span class="clock-seconds">48</span><span class="clock-until">〜&NoBreak;17:00</span></span></a>
  <div class="header-tools">
    <details class="popover header-notices" name="header-popover">
      <summary class="popover-trigger" aria-label="お知らせ、未読1件" title="お知らせ、未読1件"><svg class="ui-icon">…</svg><span class="notification-dot" aria-hidden="true"></span></summary>  <!-- 未読がなければ点を置かず、名は「お知らせ」 -->
      <div class="popover-panel">
        <section class="popover-section"><h2 class="popover-heading">お知らせ</h2>
          <a class="popover-row notice-row is-unread"><span class="notice-mark"><span><span class="notification-dot" aria-hidden="true"></span><span class="visually-hidden">未読</span></span></span><span>競技を開始しました<small>9/1 12:00</small></span></a>
          <a class="popover-row notice-all">お知らせをすべて読む</a></section>
        <section class="popover-section"><button class="popover-row push-switch" type="button" role="switch" aria-checked="false"><span class="push-text">ブラウザの通知<small>新しいお知らせを受け取れます</small></span><b aria-hidden="true">オフ</b></button></section>
      </div></details>
    <details class="popover header-settings" name="header-popover">
      <summary class="popover-trigger" aria-label="設定" title="設定"><svg class="ui-icon">…</svg></summary>
      <div class="popover-panel">
        <section class="popover-section"><p class="popover-heading settings-team">KERNEL PANIC</p><a class="popover-row">プロフィール</a></section>
        <section class="popover-section" role="group" aria-label="表示の明暗"><h2 class="popover-heading">表示の明暗</h2>
          <button class="popover-row theme-choice" type="button" aria-pressed="true">自動</button> <button class="popover-row theme-choice" type="button" aria-pressed="false">明るい</button> <button class="popover-row theme-choice" type="button" aria-pressed="false">暗い</button></section>
        <section class="popover-section"><button class="popover-row" type="button">ログアウト</button></section>
      </div></details>
  </div>
  <details class="mobile-menu" name="header-popover"><summary><span aria-hidden="true"></span><b class="visually-hidden">メニューを開く</b></summary><nav>
    <span class="mobile-team-badge">KERNEL PANIC</span>
    <a class="mobile-menu-primary">問題一覧</a> <a class="mobile-menu-primary">提出履歴</a> <a class="mobile-menu-primary">順位表</a>
    <a>大会案内</a>
  </nav></details>
</header>
```

| 画面幅 | ロゴ | 順位 | メニュー | 時計 | メニューボタン |
|---|---|---|---|---|---|
| 1400– | 1–2列 | 3列目から | 10列目の右端まで | 11–12列 | なし |
| 1121–1399 | 1–2 | 3列目から | 主な4つだけ、9列目の右端まで | 10–11 | 12列目 |
| 1001–1120 | 1–2 | 3列目から | なし | 10–11 | 12列目 |
| 761–1000（8列） | 1–2 | なし | なし | 6–7 | 8列目 |
| –760 | 左端 | なし | なし | ボタンの左 16px | 右端 |

- 順位は決まり15 の2段。時計とメニューは右揃え。下に線は引かない。
- 時計は右端に、左から「何の残りか」（12px 600、長い名は2行）、残りの時と分（`--mono` 32px）、秒（16px）の下に終わる時刻（12px）。押すと `/guide`。
- 何の残りか: 1日が分かれる日は「開始前」「前半」「休憩」「後半」（3つ以上は「第n部」）で、その区切りの残り。ほかの日は「本日の競技時間」「本日の残り時間」「本日終了」「競技終了まで」「次の競技開始まで」「競技終了」。
- 2日以上先は「28日」とだけ出し、秒を置かない。別の日に終わるときは `<span class="clock-until is-stacked">〜9/1 0:00</span>` として、日付と時刻の2行にする。
- 残りが20分未満（受付中だけ）は `.is-last-call`。残りを赤い面に白い 700 の字、秒も赤の 700。最後の1分は `.is-final` も付ける。
- 時計の列は2列ぶんで、中身が長ければ広がり、メニューに重ならない。
- 760px 以下は、名を1行にして残りの上に置き、秒と終わる時刻を省く。最後の1分（`.is-final`）だけ秒を残りの右に出す。
- ロゴの幅は 128px、761–1399px では 125px。絵の上 1/8 と左端が空いているので、左へ 1.75%、上へ 8% ずらして、縦棒を列線に、字をヘッダーの中央に合わせる。`width` と `height` の属性は必ず書く。
- 順位に出すのは、1位、自チームの1つ上、自チーム、1つ下。自チームには全問題の満点の合計を添える。ほかの3つは幅 42px だが、入りきらない分だけ同じ割合で縮む（1440 で 36.5）。
- 見ているページの、メニューの項目にだけ `aria-current="page"` を付ける（モバイルメニューも）。大会案内の3ページでは、「大会案内」に `is-current-section` を付けて現在地と同じに描く。ロゴと時計に付いても見た目は変わらない。未読がなければ `.notification-dot` を置かない。
- お知らせ（ベル）と設定（歯車）は、どの幅でも出る 40×48 の2つのボタン。順位やメニューと同じ列の右端に置く（1000px 以下は8列目のメニューボタンの左、760px 以下はメニューボタンの左）。開くと、ヘッダーの下、ページの右の余白に揃えた幅 360 の面が出る。開いているボタンには下に 2px の線。Escape、外を押す、リンクで移る、もう片方を開く、で閉じる。面は `--paper` と `--ink` の線、行は 48 以上。お知らせは新しい順に5件まで。ブラウザの通知は、使えないとき、止められているとき、準備がないときに理由を行に書く。
- **問題の詳細**では順位を出さない。`<header class="competition-header simple-header-version">` とし、`.header-performance` の代わりに `<nav class="simple-header-nav header-account">` を直接置く。メニューの位置はほかのページと同じ。
- 時刻を固定するデモの表示では、時計の名を `<span class="clock-name is-demo">デモ<wbr>モード</span>`（赤、700）、残りを 2:00 と 00 にする。順位の右クリックで `<div class="header-ranking-menu"><p class="header-ranking-menu-label">順位の表示</p><button aria-checked="true">…</button></div>` を出す。
- モバイルメニューはヘッダーの下、右端に開く。760px 以下のボタンは幅 40。1項目 56（16 + 24 + 16）。いちばん上はチーム名で、押せない。主な4つは 760px 以下だけで出る。

位置（1440）: 「順位」は x=265.3、1位の組は x=305.3 から。メニューの文字 +12、時計の名 +7、残り +3、秒 +6、終わる時刻 +23（右端 1408）、未読の点 箱 +8。4列では名が y=-1、残りが +11。

### 7.3 ログイン前のヘッダー

`<header class="admin-header signed-out-header">` の中に、7.2 の `.brand` と `<button class="theme-toggle">` だけを置く。高さ 48、下に `--ink` の線。明暗のボタンは枠つきで高さ 32（箱 +8）。

### 7.4 ページの題

```html
<h1 class="page-title">プロフィール</h1>  <!-- A: main.workspace の直下。次の要素の上の余白は 0 になる -->

<header class="linked-page-heading">  <!-- B: 順位表、提出履歴、スケジュール、お知らせ -->
  <a href="/announces">お知らせ一覧へ戻る</a>  <!-- お知らせ1件だけ -->
  <h1 class="page-title">提出履歴</h1>
  <p>チームの回答と採点状況</p>  <!-- 注記。あるときだけ -->
</header>
```

- 題の行と中身の始まりは 4.2 のとおり。注記（12/16）は題の行の下端に揃える。12列では9列目から、8列では右端に寄せる。4列では題の 16 下に置き、中身がその分（32）下がる。
- 戻るリンクは高さを取らない。ヘッダーの 16 下に重ねる（y=64 から。文字は 67）。

### 7.5 状態の囲み

読み込み中、エラー、該当なし、非公開の知らせ。中身の代わりに同じ場所に置く。

```html
<p class="state-message" role="status">読み込み中…</p>
<div class="state-message error-message" role="alert"><p>エラー文</p><button class="button-secondary">再試行</button></div>
```

幅は本文いっぱい、余白 24（枠を含む）。エラーは枠と文字が赤で、ボタンの枠は `--ink`。高さは、`p` の余白 16 を含めて 24 + 16 + 24 + 16 + 32 + 24 = 136。題 A のすぐ下では上の余白を取らない。

### 7.6 運営の枠

```html
<div class="admin-app">
  <header class="admin-header">
    <a class="brand"><span class="brand-name">ICTSC</span><span class="brand-edition">REGALIA<br>ADMIN</span></a>
    <div class="actions"><button class="theme-toggle" type="button"><span class="theme-toggle-text" aria-hidden="true"><span class="theme-toggle-label">テーマ<span class="theme-toggle-colon">: </span></span><span>ライト</span></span></button>
      <span>Ops Admin</span> <button class="button-secondary">ログアウト</button></div>
  </header>
  <div class="admin-shell">
    <nav class="admin-nav"><p class="admin-nav-heading">運営メニュー</p>
      <a class="is-current" aria-current="page">概要</a> <a>チーム</a> …</nav>
    <main class="workspace">
      <header class="admin-page-header">
        <a class="admin-back">← チーム一覧</a>  <!-- 詳細のページだけ -->
        <h1>題</h1><p class="admin-lead">説明</p>
        <div class="admin-page-actions">ボタン</div>  <!-- あるときだけ -->
      </header>
      <p class="admin-status">操作の結果</p>  <!-- 操作のあとだけ -->
      … 節（10.2）…
    </main>
  </div>
</div>
```

- メニューが 1–2列、本文が 3–12列（1440 で x=265.3 から）。間に線は引かない。メニューの1項目は 8 + 24 + 8 = 40。
- 題の下に 8 空けて説明、その 32 下から最初の節（説明が1行なら y=200）。ボタンは説明の 24 下。戻るリンクは題の上の余白に重ね、ヘッダーの 16 下。
- 1000px 以下では、メニューが本文の上の1行になる。高さ 56、下に `--line-light` の線、あふれた分は横に送り、見出しは消える。本文はその 32 下から。戻るリンクはメニューの 8 下。
- 「REGALIA ADMIN」は 1360px 以下、名前（Ops Admin）は 650px 以下で消える。
- **ログイン前**はヘッダーの右を明暗のボタンだけにし、`.admin-shell` の代わりに `<main class="workspace admin-login">` を置く。中身は `.admin-page-header` だけで、`.admin-page-actions` に `<a class="button-primary">`。題はどの幅でも y=96 から。

位置（1440）: 「ICTSC」+9、「運営メニュー」100、項目 139 から 40 ごと、題 92、説明 144、戻るリンク 63。

### 7.7 ボタン

主ボタン `.button-primary` は黒い面で枠なし。副ボタン `.button-secondary` は地の色に 1px の枠。主ボタンは1つの場所に1つまで。高さは4段で、種類でなく置く場所で決まる。横に並べるときは `<div class="actions">`（間 16、上下 24）。

| 高さ | 左右 | 文字 | 置く場所 |
|---|---|---|---|
| 56 | 24 | `12 600 +0.08em` | 回答を提出 `.button-submit`（列いっぱい） |
| 48 | 24 | `16 400` | 参加者と採点の `.form-grid` の送信（格子の1項目なので、幅はフォームいっぱい）、`.actions` の主ボタン（文字の幅）、プロフィールのログアウト |
| 48 | 16 | `16 400` | お知らせの通知設定 |
| 48 | 16 | `12 600 +0.08em` | 環境をリセット（幅 `--span-2`、文が左、↻ が右） |
| 40 | 16 | `16 400` | 運営の題の下と、節の中。節の中の `.form-grid` の送信もこれ（文字の幅） |
| 32 | 12 | `12 600` | お知らせの「既読にする」「すべて既読にする」 |
| 32 | 12 | `12 400` | 運営のヘッダー、表の中、節の見出しの右 |
| 32 | 6 | `16 400` | 指定のない副ボタン（再試行、自分が引き受ける） |

### 7.8 フォーム

```html
<form class="form-grid">
  <label>表示名<input value="Alice"></label>
  <label>自己紹介<textarea></textarea></label>
  <p role="status"></p>  <!-- 送った結果。空なら場所を取らない -->
  <button class="button-primary">更新する</button>
</form>
```

縦に積む。幅は `--span-6`（運営の節の中では `--span-5`）。1項目は ラベル 24 + 8 + 欄 48 = 80、次の項目まで 24。`textarea` は 160 から。`type` は文言の注記どおりにする（number、search、datetime-local など）。送った結果の `p` は指定のない `16/24` の文、使えない欄（`disabled`）はブラウザの既定のまま。欄ごとのエラーの形はない（13章）。位置（項目の上端から）: ラベル +0、欄 箱 +32、次の項目 +104。

### 7.9 表

問題一覧と順位表は行をグリッドで作る（9.1、9.3）。それ以外の表はすべてこれ。

```html
<div class="table-scroll"><table class="data-table">
  <thead><tr><th>枠</th><th>開始</th></tr></thead>
  <tbody><tr><td>day1</td><td class="numeric">9/1(火) 00:00</td></tr></tbody>
</table></div>
```

- 見出しも行も 40（8 + 24 + 8）。折り返すと 24 ずつ高くなり、どのセルも高さの中央に置く。表の上下は 24 空ける。運営の節の中では空けない。
- セルの左右の余白は間の半分。最初の列の左と最後の列の右は 0 なので、表の両端が本文の両端に揃う。
- 参加者の表は列の幅を決めて、文字を列線に載せる（各画面に書く）。1列目の幅を「n列ぶん + 間の半分」、ほかを「n列ぶん + 間」にすると載る。最後の列は残り。4列では決めずに任せる。
- 運営の表は決めずに `<table>` の自動の割り付けに任せる。`div` で組み直すと列の位置が合わない。
- 得点、満点、順位、日時、定員、チームの番号、回答の番号（#2）、Revision は `.numeric`。欄の中身がそれだけなら `<td class="numeric">`、文字と並ぶなら数字だけを `<span class="numeric">` で囲む。問題番号（A01）、枠の名前（day1）、「採点中」のような言葉には付けない。Discord ID、招待コード、コミットは `admin-code`（`--mono` 12px）。
- 日時は `toLocaleString("ja-JP")` の形（2026/9/1 12:00:00）。スケジュールだけ「9/1(火) 00:00」。

位置（表の上端から、2行目は +40）: 見出し +11、文字 +48、文字の中の数字 +49、欄ごと `.numeric` の数字 +50。

### 7.10 確認の窓（提出、環境のリセット、運営の操作の前に出す）

```html
<dialog class="confirmation-dialog">
  <p class="confirmation-dialog-eyebrow">操作の確認</p>  <!-- 取り消せないものは「取り消せない操作」 -->
  <h2>環境をリセットしますか？</h2>
  <p class="confirmation-dialog-message">…</p><p class="confirmation-dialog-note">減点なしの上限: 2回</p>
  <div class="confirmation-dialog-actions"><button class="button-secondary">キャンセル</button><button class="button-primary">環境をリセットする</button></div>
</dialog>
```

幅 460（回答の提出だけ 760）、余白 32（枠を含む）、画面の中央。上の枠だけ赤の 4px。「キャンセル」が左で、開いたときはこちらに枠が付く。ボタンは高さ 32 で、2等分して幅いっぱい。提出の窓は `class="answer-confirm-dialog confirmation-dialog"` とし、見出しの下に、文字数（`-note`）、`<div class="answer-confirm-preview"><div class="markdown">…</div></div>`、添付があれば `<h3>` と 7.11 の一覧を挟む。

### 7.11 添付ログの一覧（提出済みの回答、提出の確認、運営の採点）

```html
<ul class="attachment-list"><li>
  <details><summary><span class="attachment-name">app.log</span> <small>1.2 KB</small></summary>
    <pre class="attachment-content">…</pre></details>
  <button class="attachment-download" type="button" title="ダウンロード">（アイコン download）</button>
</li></ul>
```

1件の高さは 48（枠1 + 7 + 32 + 7 + 枠1）。中身は `--mono` の `12/16` で、1px の線で囲み、余白 12（枠を含む）、高さ 360 まで。

### 7.12 アイコン

`icons.html` の絵を、次の `svg` の中に入れて HTML に直接書く。大きさは CSS が決め（saved だけ 22px、線 1.7）、線の色は文字の色になる。pencil（編集）、eye（プレビュー）、file-plus（ログの添付）、close（外す、閉じる）、download、bell（お知らせ）、gear（設定。この2つは 24px）、copy（コードのコピー）、check（コピーした直後）、saved（下書きの印）。

```html
<svg class="ui-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"
  stroke-linejoin="round" aria-hidden="true">…</svg>
```

## 8. 本文（Markdown）

問題文、解説、お知らせ、ルール、自己紹介、回答の表示は、Markdown を HTML にして `<div class="markdown">` に入れる。

### 8.1 決まり

- 単独の改行は改行にしない（`<br>` を入れず、そのまま HTML に残す）。行を分けるのは、空行（段落）か、行末の空白2つ（`<br>`）。
- **1行は 32px。** ブロックの高さは必ず行の整数倍で、ブロックの間は1行空ける。見出しは上に1行、下は空けない。どのブロックの後でも、文字は同じ行の線に戻る。
- 高さが 32 の倍数にならないブロック（コード、折り返した表、図、数式）は、次の倍数まで下の余白を足す。足す量は `design.js` が測って `--baseline-fill` に入れる。1行のコードは枠を含めて 56 なので 8。
- 最初のブロックの上の余白は、問題文、お知らせ、ルール、運営の節の中、プレビューでは 0。採点の3枚組の中だけは残る。
- **右端。** 段落と箇条書きは両端を揃える。各行について「右端までの不足 ÷ 広げられる隙間の数」を出し、最大が 0.2em を超える段落だけ左揃えにする。広げられるのは空白と日本語の字の後ろ。最後の行と、手で改行した行は数えない。
- 見出しは h1 24、h2 20、h3 18、h4 16。書体は `--sans-id`、行は 32。運営の節の中では h1 20、h2 18、h3 17 に下げ、節の見出しより大きくしない。
- 箇条書きは左に間1つぶん（24、4列では 16）下げ、項目の間は空けない。引用は左に赤い 3px の線と、間1つぶん。区切り線は1行の高さを取り、上から 15 の所に引く。
- 上付き、下付き、脚注は 12px。数式は KaTeX の既定（本文の 1.21倍）で、独立した式も左に寄せる。
- 参加者が書いた文では外部の画像を読み込まず、`<span class="blocked-image">[外部の画像は表示しません: 説明] URL</span>` を出す。

### 8.2 表

列をページの列線に載せる。各列は、中身が折り返さずに入るいちばん少ない列数を取る。入りきらなければ、いちばん広い列から1列ずつ減らして折り返させる。単語の途中で切れる幅と 80px より細くはしない。それでも入らなければ横に送る。間はセルの右の余白にし、最後の列には付けない（線が列の右端で終わる）。行は 32、見出しは `--sans-read` の `12/32 500`。例: 1440 の「ホスト／アドレス」は1列ずつで、列の幅は 116.7 と 92.7。

### 8.3 コード

文中のコードは `--mono` 14px で、地も枠も付けない。コードの枠は 1px の `--ink`、余白 16（枠を含む）、`14/24`。長い行は枠の中で横に送る。右上の 8 内側に 32px 四方のコピーのボタンがホバーで出る（触る画面では常に出る）。

配色は Shiki の `github-light` と `github-dark` をそのまま使い、語の区切りも Shiki に任せる。明るい色を `style="color:…"`、暗い色を `--shiki-dark` に書く。手で書くときの色（明 / 暗）:

| 地の文字 | 命令・関数・数値 | 文字列・引数 | キー・タグ | 定数・記号 | 予約語 | 変数 | 注釈 |
|---|---|---|---|---|---|---|---|
| `#24292e` / `#e1e4e8` | `#6f42c1` / `#b392f0` | `#032f62` / `#9ecbff` | `#22863a` / `#85e89d` | `#005cc5` / `#79b8ff` | `#d73a49` / `#f97583` | `#e36209` / `#ffab70` | `#6a737d` / `#6a737d` |

### 8.4 図

画像と Mermaid の図は「列数x行数」の枠に入れる。`![説明](net.png "6x12")`、` ```mermaid 6x12 ` のように書く。列数は 2・3・4・6・8・12、行数は 1–48。

- 幅は、その列数ぶんの幅（`--col` から決まり、いっぱいを超えない）。高さは、縦横比 (列数×96 + (列数−1)×24) : (行数×32) で決まる。1440 の問題文では、6列が 676、4列が 442.7。
- 上下にだけ 1px の `--line-light` を引く。上の線はブロックの上端の 7 下、下の線は下端の 9 上。左右には引かない。
- 画像は枠に収めて切り取らず、左上に寄せる。図を押すと、`<dialog class="image-viewer">` に `<img>`（Mermaid は `<div class="image-viewer-diagram">` に `svg`）と `<button class="image-viewer-close">（アイコン close）</button>` を入れて画面いっぱいに開く。
- Mermaid は、幅を枠の列数だけ使い、高さは描いたまま。拡大せず、枠より広いときだけ縮める。枠を書かない図は、描いた幅が入るいちばん狭い列数にする。
- Mermaid の見た目は、サイトと同じ書体の 16px 700、線と枠は 2px、折れ線。面は塗らない。`:::accent` を付けた節だけ赤い面にする（暗い表示では白い面に赤い字）。

### 8.5 HTML の形

`design.js` は、次の形を見て上の決まりを当てる。

```html
<div class="markdown">
  <h2>構成</h2>
  <p>文と<code>api-gateway</code>と<a>リンク</a></p>
  <p><img class="grid-figure" style="--figure-columns: 6; --figure-ratio: 696 / 384" src="net.png" alt="…"></p>
  <div class="mermaid-diagram" data-figure="6x9"><pre class="mermaid-source">flowchart LR …</pre></div>  <!-- 枠なしは data-figure を書かない -->
  <div class="markdown-table"><table>…</table></div>
  <div class="code-block"><pre class="shiki"><code><span class="line"><span style="color:#6f42c1;--shiki-dark:#b392f0">ip</span></span></code></pre>
    <button type="button" class="code-copy" aria-label="コードをコピー">（アイコン copy）</button></div>
  <ul class="contains-task-list"><li class="task-list-item"><input type="checkbox" checked disabled> 再現の確認</li></ul>
  <p>説明<sup><a href="#fn-1">1</a></sup></p>
  <section class="footnotes"><h2>脚注</h2><ol><li id="fn-1"><p>…</p></li></ol></section>
</div>
```

数式や Mermaid のあるページだけ、`design.css` と `design.js` より前に次を読み込む。数式は `katex.render(式, 要素, { displayMode })` で HTML にし、独立した式は `<span class="katex-display">` を `.markdown` の直下に置く。

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/katex@0.16.47/dist/katex.min.css">
<script src="https://cdn.jsdelivr.net/npm/katex@0.16.47/dist/katex.min.js"></script>
<script src="https://cdn.jsdelivr.net/npm/mermaid@11.17.2/dist/mermaid.min.js"></script>
```

## 9. 参加者の画面

### 9.1 問題一覧 `/problems`

ページの題は出さず、`<h1 class="visually-hidden">問題一覧</h1>` を置く。日ごとの `section` を縦に並べる。題はページの題と同じ見た目で、1つ目の上だけ 48（4列では 32）空ける。まとまりの間は 64。

| 部分 | 1440 以上 | 761–1439 | 4列 |
|---|---|---|---|
| 見出し行 48 | ID 1列目、得点 2列目、カテゴリ 3–4列、問題 5列目から | ID 1、得点 2–3、カテゴリ 4–5、問題 6列目から | 間 16 を挟んで3等分（状態・得点・カテゴリ） |
| 行 | 56 = 16 + 24 + 15 + 線1 | 同じ | 112 = 12 + 32 + 4 + 32 + 4 + 16 + 11 + 線1 |

```html
<section class="problem-table">
  <h2 class="problem-day-heading page-title">2日目の問題</h2>
  <div class="problem-row problem-heading">
    <span class="problem-heading-filter"><details class="column-filter">
      <summary><span class="filter-label-desktop">問題ID / 状態</span><span class="filter-label-mobile">状態</span></summary>
      <div class="column-filter-menu"><fieldset><legend>状態で絞り込む</legend>
        <label><input type="checkbox"><span>未回答</span></label> …  <!-- 採点中 / 満点 / 部分点 / 0点 -->
      </fieldset></div></details></span>
    <span class="problem-heading-filter">…得点…</span> <span class="problem-heading-filter">…カテゴリ…</span> <span>問題</span>
  </div>
  <a class="problem-row" href="/problems/A02">  <!-- 受付を終えたものは is-answer-closed を足す -->
    <span class="problem-id"><b>A02</b><span class="visually-hidden">再提出可能まで32分</span></span>
    <span class="problem-score"><span class="problem-score-value"><b>80</b><small>/ 150</small></span>
      <em class="problem-cooldown-badge" aria-hidden="true">再提出まで<b>32</b>分</em></span>
                      <!-- 採点中と提出済みは <em class="problem-pending" aria-hidden="true">採点中</em>。どちらもなければ置かない -->
    <span class="problem-category">サーバー</span>
    <span class="problem-title"><small class="answer-closed-label">受付時間外</small>  <!-- 受付を終えたものだけ -->
      <span class="problem-title-text">Webサーバーに接続できない</span></span>
  </a>
</section>
```

- 得点がまだない問題は「—」。状態の1行は、待ち、採点中、提出済みの順で最初の1つだけを得点の下に置き（待ちと採点中が重なれば待ち）、行の高さと文字の位置を変えない。
- 4列では、1段目が ID と「状態　得点」、2段目が問題名、3段目がカテゴリ（12px）。「問題」の見出しは消える。
- メニューは見出し行のすぐ下に、見出しの左端から幅 220 で開く。4列では2つ目を見出しの中央、3つ目を右端に揃える。
- 選んだ列の `summary` に `class="is-filtered"` を付ける。1つでも選んだら、最初の `section` の前に `<div class="table-tools"><button class="filter-reset">絞り込みを解除</button></div>` を置く。題の行の右端に重なり、高さは取らない。4列では題の上に左揃えで置く。
- 該当がなければ 7.5 の囲みで「該当する問題はありません。」。

| 位置 | ID | 得点 | / 満点 | 状態の1行 | 受付時間外 | 問題名 | カテゴリ |
|---|---|---|---|---|---|---|---|
| 行 56 | +14 | +15 | +23 | +37 | +22 | +14 | +18 |
| 行 112 | +14 | +15 | +23 | +22 | 問題名の左 | +49 | +83 |

見出し行の文字 +14.5。メニューの中（メニューの左上から）: 題 (18, +16)、項目 (54, +52) から 36 ごと。

### 9.2 問題の詳細 `/problems/<ID>`

`<body class="detail-page">`。ヘッダーは順位のない形（7.2）。

| 部分 | 12列 | 8列 | 4列 |
|---|---|---|---|
| 問題ナビ | 1–2列 | 1–2列 | ヘッダーのすぐ下を横に送る帯。高さ 56、画面の端から端まで |
| 題と情報の行 | 3–12列 | 3–8列 | いっぱい |
| 問題文、再展開、提出履歴 | 3–8列 | 3–8列 | いっぱい |
| 回答欄 | 9–12列。画面の上から 24 に張り付く | 問題文の下、3–8列 | 問題文の下 |

左右のまとまりは、3本の横の線を共有する。

| 線 | 761px 以上 | 4列 | 左（問題ナビ） | 右 |
|---|---|---|---|---|
| 題 | 40（y=96） | 32（y=136） | 「問題一覧」。題と下端を揃える | 題 |
| 情報 | 32（y=144） | 1行 24（y=176） | 最初の日の札 | カテゴリ、得点、受付 |
| 中身 | y=208 から | 情報の 24 下から | 1件目 | 問題文、「回答」 |

```html
<main><div class="detail-layout">
  <nav class="problem-rail" aria-label="問題ナビゲーション">
    <a class="problem-rail-label" href="/problems">問題一覧</a>
    <section class="problem-rail-group">
      <h2><span class="visually-hidden">ステージ: </span><span class="rail-stage-label">2日目</span></h2>
      <a class="is-active has-status" aria-current="page">  <!-- 受付を終えたものは is-answer-closed を足す -->
        <b>B02</b><span class="rail-score"><strong>300</strong><small>/ 300</small></span>
        <span class="rail-title">コンテナが起動を繰り返す</span>
        <span class="rail-cooldown" aria-hidden="true">再提出まで<b>32</b>分</span>
                      <!-- 採点中、提出済み、受付時間外は <em class="rail-pending" aria-hidden="true">…</em> -->
        <span class="problem-preview"><strong>コンテナが起動を繰り返す</strong><small>サーバー</small>  <!-- 吹き出し。全部の問題に入れる -->
          <span class="preview-status">採点済み</span><span class="preview-score">300点 / 300点満点</span>
          <span class="preview-cooldown">再提出まで<b>32</b>分</span></span>
                      <!-- 受付を終えたものは <span class="preview-closed">回答終了 / 閲覧のみ</span> -->
      </a>
    </section>
  </nav>
  <article class="problem-content">
    <header class="problem-hero"><h1>B02:コンテナが起動を繰り返す.</h1>  <!-- 「ID:題.」の形。空白は入れない -->
      <p class="problem-meta"><span>サーバー</span>
        <span class="problem-score-summary"><strong>300点</strong><span>/ 300点満点</span></span>
        <span class="problem-cooldown"><span>回答受付中</span></span></p>
         <!-- 待ち <span class="problem-cooldown is-waiting"><span>再提出まで</span><strong>10</strong><small>分</small></span>
              終了 <span class="problem-cooldown is-answer-closed"><span>回答終了</span></span>
              再展開の進行中と終了直後は、最後に <span class="problem-deployment" role="status">再展開中</span> を足す -->
    </header>
    <div class="content-grid">
      <section class="reading-section"><div class="reading-copy"><div class="markdown">…</div></div></section>
      <section class="answer-section">…回答欄…</section>
      <section class="content-section">…再展開…</section>
      <section class="content-section" id="answer-history">…提出履歴…</section>
    </div>
  </article>
</div></main>
```

**問題ナビ**

- 1件は 64 = 8 + 24 + 24 + 7 + 線1 の2段で、1段目が ID と得点、2段目が題と状態。状態は、待ち、採点中、提出済み、受付時間外の順で最初の1つだけを出し、どれかがあれば `has-status` を付ける（受付時間外の行にも）。題は入りきらなければ「…」。
- 日の札は高さ 16、左右 8。1つ目の札は情報の行に並び、その 32 下から1件目。まとまりの間は 24。
- いまの問題は ID と題を 700 にし、題に 2px の下線。受付を終えた問題は灰色にするが、「/ 満点」だけは `--ink` のまま。
- 吹き出しは幅が3列ぶんで、上端がその行、左端が3列目の列線。状態の言葉は「未回答」「採点済み」「最新の提出を採点中」「提出済み（競技終了後に採点）」で、待ちとは別に必ず出す。4列では出ない。
- 4列では1件が 176×56（上 4、下 3 + 線1）の横並びになり、「問題一覧」は幅 72、日の札は幅 94 の枠に入る。開いたとき、いまの問題を帯の中央まで送る（`design.js`）。

位置（1件の上端から）: ID +8、得点 +9、/ 満点 +13、題と状態 +35（中の数字は 1 下）。4列ではどれも 4 小さい。吹き出しの中は 題 +8、カテゴリ +35、状態 +67、得点 +68。

**回答欄**

```html
<form class="answer-form">
  <div class="answer-heading-row"><h2>回答</h2><div class="answer-heading-tools">
    <span class="draft-save-status"><button class="draft-save-icon" type="button">（アイコン saved）</button>  <!-- 下書きを保存したあとだけ -->
      <span class="draft-save-tooltip" role="tooltip">このブラウザに保存済み <time>12:00:00</time></span></span>
    <button type="button" role="switch" class="answer-preview-switch" aria-checked="false" aria-label="プレビュー"><span
      class="answer-preview-option is-active">（アイコン pencil）</span><span class="answer-preview-option">（アイコン eye）</span></button>
  </div></div>
  <label class="visually-hidden" for="answer">回答</label>
  <div class="answer-edit-area">
    <div class="answer-editor"><textarea id="answer" rows="8" placeholder="原因 / 実施した変更 / 復旧確認の結果を記入してください"></textarea></div>
    <div class="answer-resizer" role="separator" tabindex="0"></div>
  </div>
  <p class="answer-length">0 / 3,000 文字 <span class="visually-hidden">（改行を除く）</span></p>
  <div class="answer-attachments"><button type="button" class="answer-attach-button">  <!-- 添付を受け付ける問題だけ -->
    <span>ログの添付（ここにドロップも可、.txt / .log、各1MB、3件まで）</span>（アイコン file-plus）</button></div>
       <!-- 受け付けない問題では、代わりに <p class="answer-no-attachments">この問題ではログを添付できません。必要なログは回答欄に記入してください。</p> -->
  <p class="answer-cooldown" role="status">再提出まで <span class="numeric">10</span>分<span class="numeric">0</span>秒</p>  <!-- 待ちのあいだだけ -->
  <div class="answer-actions"><button class="button-primary button-submit" disabled>回答を提出</button></div>
</form>
```

- 縦: 見出し 32、16、入力欄 456（画面の高さ 900 のとき。8列では 240、4列では 280）、8、文字数 16、16、提出ボタン 56。添付があれば文字数の 16 下に 48 以上のボタンが入り、その 16 下に提出ボタン。添付を受け付けない問題では、ボタンの代わりに 12/16 の文が入る。待ちの1行（16）は文字数の 8 下に入り、提出ボタンが 24 下がる。
- 12列の入力欄は初期表示で提出ボタンまで画面に収まる高さにする。画面の高さから 440（上の 256 と、下の文字数・添付・待ち・提出ボタンの 184）を引いて 8 の倍数に切り捨て、240 から画面の 70% までに収める。下書きの選択が出ているあいだは `.answer-edit-area` に `is-below-drafts` を付け、さらに 232（選択の 192、その下の 16、文が3行になる幅のための 24）を引く。
- 何も書いていないとき、待ちのとき、受付が終わったとき、文字数を超えたとき、提出ボタンは `disabled`。受付が終わった問題では `textarea` も `disabled`。文字数を超えたら `.answer-length` に `is-over`（赤、700）。
- プレビューにすると `aria-checked="true"` にして `is-active` を目の側へ移し、`.answer-edit-area` の代わりに `<div class="answer-preview"><div class="markdown">…</div></div>` を置く。何も書いていなければ `<p>回答が入力されていません</p>`。
- 入力欄の左下の角をつまむと、幅（360 以上。問題文は 320 以上残す）と高さ（8 刻みで、240 から画面の 70% まで）が変わる。狭めた分は問題文が広がる。幅は `.content-grid` の `--answer-width` に入れる。ダブルクリックで元に戻す。
- 記述欄では Tab が字下げになる。欄に入って最初に押したときだけ、`textarea` の次に `<p class="tab-hint" role="status">ヒント: Esc で入力欄からフォーカスが外れます</p>` を 4 秒出す（黒い面で、欄の右下の内側 8。ログの作成欄も同じ）。

位置（見出しの行の上端から）: 「回答」+1（問題文が h2 で始まらないときは +2.5。12章）、切り替え 箱 +0（68×32、右端）、入力欄 箱 +48、文字数 +511、添付できない旨の文 +543、提出ボタン 箱 +576。添付があると、添付 箱 +544、提出 箱 +608。待ちのときは、待ち +567、提出がさらに 24 下がる。入力欄より下は、8列ではどれも 216、4列では 176 減る（375 では添付の文と添付できない旨の文が2行になり、提出がさらに 8 と 16 下がる）。

**下書きの選択**（別のタブに内容の異なる下書きがあるときだけ、`.answer-heading-row` の次）

```html
<section class="draft-conflict" aria-label="下書きの選択">
  <p role="alert"><strong>別のタブに内容の異なる下書きがあります。</strong>このタブの下書きも保存済みです。使う下書きを選ぶと、ほかは削除されます。</p>
  <!-- 保存に失敗している間は「このタブの下書きも保存済みです。」を外す -->
  <button class="button-secondary" type="button">このタブの下書きを使う</button>
  <div>  <!-- 別のタブの下書きごとに1つ -->
    <details><summary>別のタブの下書き（<time class="numeric">12:00:00</time>、120 文字）</summary><pre>…</pre></details>
    <button class="button-secondary" type="button">別のタブの下書きを使う</button></div>
</section>
```

枠は `--accent` で、内側の余白 16。文は 12/24、ボタンは高さ 32 で幅いっぱい。`summary` は 24 の行の上に 4 空けて、高さを 32 以上とする。行の高さを 32 にすると、WebKit では三角の書体が行を押し広げる。

**添付したログ**（`.answer-attachments` の中、ボタンの下）

```html
<ul class="answer-drop-errors" role="alert"><li>a.png: .txt か .log のファイルだけ添付できます</li></ul>
<ul class="answer-attachment-list"><li>
  <details><summary><span>app.log</span> <small>1.2 KB</small></summary><pre class="answer-attachment-content">…</pre></details>
  <button type="button" class="answer-attachment-remove">（アイコン close）</button></li></ul>
<div class="log-composer">  <!-- ボタンを押したときに開く作成欄 -->
  <label class="log-composer-name">ファイル名<input value="log-1.txt"></label>
  <div class="log-composer-editor"><textarea rows="8" placeholder="ログを貼り付けるか、ファイルから読み込んでください"></textarea><div class="answer-resizer"></div></div>
  <p class="log-composer-error" role="alert">ログの内容を入力してください</p>
  <div class="log-composer-actions"><label class="button-secondary">ファイルからアップロード <input type="file" class="visually-hidden"></label>
    <span class="log-composer-spacer"></span><button type="button" class="button-secondary">キャンセル</button><button type="button" class="button-primary">添付</button></div>
</div>
```

ファイルを画面に持ち込んでいる間は `.answer-attachments` に `is-drop-ready`、真上では `is-drop-over` も付ける。文は「ここにドロップしてログを添付」「離すと添付します（.txt / .log）」に変える。

**再展開と提出履歴**

```html
<section class="content-section"><h2>再展開</h2>
  <p class="deployment-limit"><span>減点なしの上限: </span><b><span class="numeric">2</span>回</b></p>  <!-- 自動で減点する問題だけ -->
  <button class="button-secondary button-reset detail-reset" type="button">環境をリセット</button>
  <p>再展開履歴はありません。</p>  <!-- 履歴があれば、代わりに次の ul -->
  <ul class="deployment-list"><li><span><span class="numeric">#2</span></span><span>展開中</span><span><time class="numeric">9/2 11:50</time></span><span>減点 <span class="numeric">0</span></span></li></ul>  <!-- 減点は、自動で減点する問題だけ -->
</section>
<section class="content-section" id="answer-history"><h2>提出履歴</h2>
  <p>提出はありません。</p>  <!-- 履歴があれば、代わりに次の表 -->
  <table class="data-table"><thead><tr><th>回答</th><th>提出日時</th><th>得点</th></tr></thead>
    <tbody><tr><td><a><span class="numeric">#2</span> を見る</a></td><td class="numeric">2026/9/2 11:50:00</td><td><span class="numeric">120</span></td></tr></tbody></table>  <!-- 採点前は span を外して「採点中」 -->
  <article class="selected-answer" id="selected-answer">  <!-- 選んだ回答。#selected-answer で開くと、ここまでスクロールする -->
    <h3>提出 <span class="numeric">#2</span>・<time class="numeric">2026/9/2 11:50:00</time>・<span class="numeric">120</span>点</h3>  <!-- 採点前は「採点中」 -->
    <div class="reading-copy"><div class="markdown">…</div>
      <h4 class="answer-history-attachments">添付したログ</h4>（7.11 の一覧）</div></article>
</section>
```

- 問題文の終わりから 48 空けて再展開、続けて提出履歴。どちらも上 24・下 48 の余白を持つ。1000px 以下では、問題文、回答欄、再展開、提出履歴の順に積む。
- 見出しは小さい `12/24 600 +0.1em`。問題文の見出しより弱くして、続きに見せない。
- 提出履歴の表は、回答 2列、提出日時 2列、得点が残り。選んだ回答は `--ink` の枠で囲む。枠は左右の間へ 12 はみ出させ、中の文字は列線に残す。再展開の履歴は1行 40 で、番号1列、状態1列、要求日時2列、減点が残り（4列では2列2段）。状態は「待機中」「展開中」「完了」「失敗」。

位置（節の上端から）: 見出し +27、回数 +64、「減点なしの上限」+68、ボタン 箱 +104、「再展開履歴はありません。」+168、次の節 +256。自動で減点しない問題では「減点なしの上限」の行がなく、ボタンから下が 40 上がる。提出履歴は、「提出はありません。」+64、表なら見出し +83 と1行目 +120。

### 9.3 順位表 `/ranking`

題 B（注記なし）の下に、見出し行 48 と行 56。自チームの行だけ 72 で、赤い面を左右に間の半分はみ出させる。中の文字は列線に残る。

| | 順位 | チーム | 得点 |
|---|---|---|---|
| 761px 以上 | 1列目 | 2列目から、右端の2列の手前まで | 最後の2列、右揃え |
| 4列 | 上の段の左 | 下の段。名前 20px、その下に所属 | 上の段の右 |

```html
<section class="ranking-table">
  <div class="ranking-row ranking-heading"><span>順位</span><span>チーム</span><span>得点</span></div>
  <div class="ranking-row is-team"><span class="ranking-position">12</span>  <!-- is-team と印は自チームだけ -->
    <span class="ranking-team"><strong>KERNEL PANIC</strong><small>ICTSC</small><span class="ranking-own-marker">自チーム</span></span>
    <span class="ranking-score">1,230</span></div>
</section>
```

- 3つの文字は下端を揃え、その行を高さの中央に置く。大文字と数字は中央より上に見えるので、2px（自チームは 4px）下げてある。
- 4列では見出し行が消え、行は 112（16 + 24 + 8 + 48 + 15 + 線1）。自チームの行の左右の余白は 12。
- 凍結中は注記に「順位表は凍結中です」と時刻。公開前は 7.5 の囲みで「採点は競技終了後に行います。順位は最終結果の公開後に表示されます。」、空なら「順位はまだありません。」。

| 位置 | 順位・得点 | 名前 | 所属 | 印 |
|---|---|---|---|---|
| 行 56 | +17.5 | +16.5 | +20.5 | |
| 自チーム 72 | +23 | +22 | +30 | +30 |
| 4列 112 | +18（自チーム +15） | +45 | +75 | +75 |

### 9.4 提出履歴 `/activity`

題 B（注記「チームの回答と採点状況」）の下に 7.9 の表。12列では 提出日時 2列、問題 6列、回答 2列、得点が残り。8列では4つとも2列。

```html
<div class="table-scroll activity-table"><table class="data-table">
  <thead><tr><th>提出日時</th><th>問題</th><th>回答</th><th>得点</th></tr></thead>
  <tbody><tr><td class="numeric">2026/9/2 11:50:00</td><td><span>B02</span> コンテナが起動を繰り返す</td>
    <td><a>回答 <span class="numeric">#2</span> を見る</a></td>
    <td><span class="numeric">120</span> / <span class="numeric">300</span></td></tr></tbody>  <!-- 採点前は <span class="numeric">120</span> の代わりに <span>採点中</span> -->
</table></div>
```

- 0件のときは表の見出し行を残し、その下に `<p>提出はありません。</p>`。
- 4列では1件を縦に積む。日時（12px）、問題（600）、左に得点・右に回答で、高さ 120 = 16 + 24 + 8 + 24 + 8 + 24 + 15 + 線1。見出し行は読み上げにだけ残す。位置は 日時 +20、問題 +48、得点と回答 +80。

### 9.5 お知らせ `/announces` と1件 `/announces/<slug>`

一覧は、題 B（注記なし）、通知の設定、24 空けて右揃えの「すべて既読にする」、24 空けてお知らせ。お知らせは日時が 1–2列、中身が 3–10列（8列では 3–8列）で、上 24・下 23・線1。4列では日時、題、本文を縦に積む。1件のページは、題 B（戻るリンクつき）の下に8章の本文だけ。

```html
<section class="notification-settings"><div><h2>Web Push通知</h2><p>新しいお知らせをブラウザの通知で受け取れます。</p></div>
  <button class="button-secondary">通知を有効にする</button>
  <p class="form-error" role="alert">エラー文</p></section>  <!-- あるときだけ。次の行をいっぱいに使う -->
<div class="actions notice-actions"><button class="button-secondary">すべて既読にする</button></div>
<article class="notice-entry"><time>2026/9/1 12:00:00</time>
  <div><h2><a>競技を開始しました</a></h2><div class="markdown">…</div><button class="button-secondary">既読にする</button></div></article>
```

位置（1件の上端から）: 題 +24、日時 +28、本文 +60、本文が1行ならボタン 箱 +104。4列では 日時 +28、題 +56、本文 +92。

### 9.6 大会案内の切り替えと、スケジュール `/guide`

`/guide`（スケジュール）、`/guide/rule`（ルール）、`/guide/teams`（チーム）の3ページは、`<main>` の先頭に同じ切り替えを置く。高さ 48、ヘッダーのすぐ下。項目は `600 16`、間 24。いまのページは 700 と 2px の下線。題以下は、切り替えの 48 だけ下がる。前の `/schedule` `/rule` `/teams` は、検索語とハッシュを保って移す。

```html
<main><nav class="guide-switch" aria-label="大会案内"><a aria-current="page">スケジュール</a> <a>ルール</a> <a>チーム</a></nav>…</main>  <!-- ルールとチームは、切り替えの下を <div class="workspace"> で包む -->
```


題 B（注記「競技時間（日本時間）」）の下に 7.9 の表。12列では 枠 2列、開始 3列、終了 3列、状態が残り。8列では4つとも2列。開催中の行は太さ 700 で、状態の言葉も赤。

```html
<div class="table-scroll schedule-table"><table class="data-table">
  <thead><tr><th>枠</th><th>開始</th><th>終了</th><th>状態</th></tr></thead>
  <tbody><tr class="is-running"><td>day2</td><td class="numeric"><time>9/2(水) 00:00</time></td><td class="numeric"><time>9/2(水) 14:13</time></td>
    <td><span class="schedule-state is-running">開催中</span></td></tr></tbody>  <!-- 開始前 is-upcoming / 終了 is-ended -->
</table></div>
```

### 9.7 チーム `/guide/teams`

`div.workspace`（上の余白 0）と題 A。1チームが1つの節で、上に線。線の 23 下にチーム名（20px）と所属（12px）、その 16 下から1人2列ずつ並べる。12列で6人、8列で4人、4列では1人ずつ縦に。人と人の縦の間は 24。

```html
<section class="content-section"><header class="team-heading"><h2>開発チーム</h2><p>ICTSC</p></header>
  <div class="team-members"><article class="team-member"><h3>山田 花子 <small>@dev-hanako</small></h3>
    <div class="markdown">…</div></article></div></section>  <!-- 自己紹介がなければ .markdown を置かない -->
```

自己紹介は8章の本文だが、列が狭いので 12px、1行 24px。位置（節の上端から）: チーム名 +25、所属 +33、表示名 +76、@名前 +81、自己紹介 +115。

### 9.8 ルール、プロフィール、ログイン、参加登録

どれも `main.workspace` と題 A（ルールは `main` の中の `div.workspace`、上の余白 0）。

- **ルール `/guide/rule`**: 題のすぐ下に8章の本文だけ。幅はいっぱい。
- **プロフィール `/profile`**: 題のすぐ下に 7.8 のフォーム（競技者名は `disabled`、表示名、自己紹介、「更新する」）。その 48 下に `<section class="profile-account"><h2>アカウント</h2><button class="button-secondary profile-logout">ログアウト</button></section>`。位置（節の上端から）: 見出し +57、ボタン 箱 +104。
- **ログイン `/signin`**: ヘッダーは 7.3。題のすぐ下に説明の `<p>`、24 空けて `<div class="actions"><a class="button-primary">Discordでログイン</a></div>`。
- **参加登録 `/signup`**: ヘッダーは 7.3。題のすぐ下に 7.8 のフォーム（招待コード、競技者名、表示名、「登録する」）。チームが決まっている人には、招待コードの代わりに `<p>参加チーム: …</p>`。

## 10. 運営の画面

枠は 7.6。どの画面も、題と説明の下に「節」を縦に並べる。4列でも表は最小 580 のままで、節の中で横に送る。

### 10.1 画面と節

| 画面 | 節（上から） |
|---|---|
| 概要 `/admin/` | 件数の札4つ（10.3）、配信コンテンツ（右にリンク「コンテンツへ →」。札、事実1つ） |
| チーム `/admin/teams` | 登録済みチーム（右に件数。表。チーム名はリンク）、チーム作成（フォーム） |
| チーム詳細 `/admin/teams/<番号>` | 戻る。基本情報（右にチームの色の札。事実1つ、フォーム）、メンバー（右に人数。表）、招待（右に件数。フォーム、表か「招待はありません。」）、チームの削除（取り消せない操作。段落、副ボタン） |
| 参加者 `/admin/contestants` | 参加者一覧（右に人数。検索欄だけの `<div class="form-grid">`、表）。参加者の欄は `<strong>` の名前、`<br>`、`<small>` のユーザー名。Discord ID は `admin-code` |
| コンテンツ `/admin/content` | 配信状態（右に札。事実1つ）、配信内容を更新（段落、フォーム）、競技セクション、問題、お知らせ（それぞれ右に件数、表） |
| 問題の内容 `/admin/content/problems/<ID>` | 戻る。表示する版（フォーム）、問題情報（事実）、問題本文、問題解説（8章の本文） |
| 採点 `/admin/submissions` | 10.4 |
| 採点の詳細 `/admin/submissions/<問題>/<チーム>/<番号>` | 戻る。10.5 |
| 得点・順位 `/admin/scores` | 題の下に「得点を再計算」（副）と「最終得点を公開」（主）。ランキング（右に札。事実1つ、表）、問題別得点（右に件数。表） |
| 再展開 `/admin/deployments` | 再展開を要求（段落、フォーム）、再展開履歴（右に件数。表。状態は札、コミットは `admin-code`、操作は `<div class="admin-row-actions">` に副ボタン2つ）、開いた履歴のイベント（右に「閉じる」。表） |
| 競技設定 `/admin/settings` | ルール（段落、8章の本文）、ランキング凍結（段落、事実1つ） |

コミットを入れる欄は `<input class="admin-code">`。説明文の中の `<code>` は `--mono` 14px。

### 10.2 節と、その中の部品

```html
<section class="admin-panel">  <!-- 取り消せない操作は admin-danger を足す -->
  <div class="admin-panel-heading"><h2>配信状態</h2>
    <span class="admin-panel-aside">1 チーム</span></div>  <!-- この span の中に、件数、札、<a class="text-link">、ボタンのどれかを入れる。何もなければ span ごと置かない -->
  <div class="admin-meta"><span class="admin-badge is-active">配信中</span></div>  <!-- 見出しの下に置く札（概要）。コンテンツの配信状態は、見出しの右の admin-panel-aside に入れる -->
  <dl class="admin-facts"><div><dt>満点</dt><dd class="numeric">100</dd></div><div><dt>commit</dt><dd class="admin-code">aaaa…</dd></div></dl>  <!-- 事実の一覧 -->
  <p class="admin-empty">招待はありません。</p>  <!-- 0件のとき -->
</section>
<span class="team-badge" style="--team-color:#A6E35F;--team-text:#1D252D">Existing Team</span>  <!-- チームの色の札。見出しの横では admin-panel-aside の中に入れる -->
```

- 節の上に `--line` の線、23 空けて見出しの行 24（`20/24 700`）、16 空けて中身。節と節の間は 48。650px 以下では線の下が 15、間が 40。
- 右の注記は 12px で、見出しと下端を揃える。札が入るときだけ高さの中央に揃える。
- 中の `p` は上下 16。見出しの下の 16 と重なるので、段落で始まっても間は変わらない。フォームの下に表か「ありません」が続くときは 32 空ける。
- 取り消せない操作の節は、上の線を 2px の赤にし、見出しも赤にする。
- 事実の一覧は1行 24、間 8。ラベルは 12px 600 で幅 `--span-2`。数字だけの値と日時は `numeric`、ID とコミットは `admin-code`、ほかは何も付けない（「3,000 文字（改行を除く）」も）。値はどのページでも5列目の列線（1440 で 498.7。4列では3列目）から始まる。
- 札は高さ 24 の枠。進行中（配信中、凍結中、待機中、展開中）だけ `is-active` を付けて赤にする。完了、失敗、公開中は `--ink`。
- チームの色の札は、文字の周りに上下 8・左右 16 の面。文字の色は、面の明るさに応じて `#1D252D` か `#FFFFFF`。「チームカラー」の `<select>` には、次の17色のコードをそのまま文字として並べる（既定は `#A6E35F`）: `#FFE000` `#FF6C2F` `#D6CACB` `#0083C3` `#397E58` `#BF53B6` `#5B5D62` `#3F43AD` `#00A95C` `#00CDC2` `#7758B3` `#A6E35F` `#FAAF3F` `#00B4E4` `#EE536B` `#DF547D` `#65428A`。

位置（節の上端から）: 見出し +21、注記 +29、中身 箱 +64。650px 以下は +13、+21、箱 +56。

### 10.3 件数の札

```html
<div class="admin-summary-grid"><a class="admin-summary-card"><span class="admin-summary-label">チーム</span><span
  class="admin-summary-number">1</span><span class="admin-summary-footer">登録済みチームを管理 →</span></a></div>
```

1つが2列ぶんで、本文の10列に左から4つ並べる（右の2列は空く。4列では2つずつ2段）。高さ 128 = 線1 + 15 + ラベル 24 + 8 + 数 48 + 8 + 案内 24。案内が折り返しても下端は揃う。位置: ラベル +19、数 +41、案内 +107。

### 10.4 採点の一覧

```html
<section class="admin-panel"><h2>回答を絞り込む</h2>  <!-- 見出しの行を使わず、直接置く（20/32） -->
  <div class="admin-filter-grid">
    <label>問題（複数選択可）<select multiple size="4"><option>A01</option></select></label>
    <label>チーム（複数選択可）<select multiple size="4"><option>Existing Team</option></select></label></div>
  <div class="actions"><label><input type="checkbox"> 直近20分のみ</label> … <button class="button-secondary">条件をクリア</button></div>
</section>
<div class="grading-board">
  <section class="grading-column"><header class="grading-column-header"><h2>採点完了</h2><span>1 件</span></header>
    <div class="grading-card">  <!-- 0件なら <p class="admin-empty">該当する回答はありません。</p> -->
      <a class="grading-card-link"><strong>A01: Reliable DNS</strong><span>Existing Team / #1</span>
        <span class="grading-card-submitted"><time class="numeric">2026/9/1 12:00:00</time><span class="grading-card-age">提出から <b class="numeric">5</b> 分</span></span>
        <span><b class="numeric">72 / 100</b> 点</span></a>  <!-- 採点できないときは次に <span class="grading-card-blocked">理由</span> -->
      <div class="grading-card-meta"><span>自分の担当</span></div>  <!-- ほかの人なら <span>担当: <span class="numeric">1234…</span></span> -->
      <div class="grading-card-actions"><label>移動先<select><option>採点完了</option></select></label><button class="button-secondary">自分が引き受ける</button></div>
    </div></section>
</div>
```

- 選ぶ欄は高さ 144 で2つ並べ（650px 以下は1段）、16 下に、チェックボックス3つと「条件をクリア」。
- 3列（採点待ち、採点中、採点完了）は間 `--grid-gutter`。1列は最小 300 で、入りきらない画面では横に送る。列の上に `--line` の線。「移動先」は `select` の上に載る。

位置（列の上端から）: 見出し +17、件数 +21、札 箱 +64。札の上端から: 題 +16、12px の行 +51 / +83 / +115（中の `.numeric` は 1 下）、担当 +151、「移動先」+187、`select` とボタン 箱 +208、下端 +256。札どうしは 16。

### 10.5 採点の詳細

```html
<p class="admin-lead">Existing Team · Alice · <time class="numeric">2026/9/1 12:00:00</time><span class="grading-detail-age">提出から <b class="numeric">5</b> 分</span></p>
<!-- ↑ 7.6 の説明の所。時刻と札の間に空白を入れない -->
<div class="grading-detail-meta"><span>現在の得点: <strong class="numeric">72 / 100</strong></span><span>担当: <span class="numeric">123456789012345678</span></span>
  <button class="button-secondary">自分が引き受ける</button></div>
<div class="grading-panes">
  <section class="grading-pane" style="flex: 23 1 0px">
    <header class="grading-pane-header"><h2>提出時点の問題</h2><button class="button-secondary">閉じる</button></header>
    <div class="grading-pane-content">
      <p class="admin-badge">提出時点の版を表示中</p>  <!-- 問題がそのあと変わったときだけ -->
      <div class="markdown">…</div>
      <details><summary>問題解説</summary><div class="markdown">…</div></details>
      <details><summary>提出時の commit</summary><code>bbbb…</code></details></div>
  </section>
  <div class="grading-resizer" role="separator"></div>
  <section class="grading-pane" style="flex: 55 1 0px">
    <header class="grading-pane-header"><h2>回答</h2><button class="button-secondary">閉じる</button></header>
    <div class="grading-pane-content">
      <div class="grading-answer-toolbar"><div class="grading-answer-toolbar-top">
        <div><small class="grading-answer-eyebrow">提出された回答</small><h3>今回の回答 #1</h3></div>
        <div class="grading-answer-actions"><button class="button-secondary grading-copy-markdown">Markdown をコピー</button></div></div></div>
      <div class="grading-answer-lines">  <!-- 書かれたままの行を1行ずつ -->
        <div class="grading-answer-line"><div class="grading-line-source"><button class="grading-line-number">1</button><span class="grading-line-text"># 回答</span></div></div></div>
      <details class="grading-markdown-preview"><summary>今回の回答を Markdown で表示</summary><div class="markdown">…</div></details></div>
  </section>
  <div class="grading-resizer" role="separator"></div>
  <section class="grading-pane" style="flex: 22 1 0px">
    <header class="grading-pane-header"><h2>採点</h2><button class="button-secondary">閉じる</button></header>
    <div class="grading-pane-content">
      <form class="form-grid"><label>得点<input type="number"></label><label>全体コメント<textarea></textarea></label><button class="button-primary">採点結果を送信</button></form>
      <h3>採点履歴</h3>
      <ol class="grading-history"><li><strong><span class="numeric">82</span> 点</strong> · judge-a<br><small class="numeric">2026/9/1 12:00:00</small><p>初回採点</p></li></ol></div>  <!-- まだなければ <ol> の代わりに <p class="admin-empty">採点履歴はありません。</p> -->
  </section>
</div>
```

- 説明の 32 下に得点・担当・ボタンの行（32）、24 空けて3枚組（1440 で y=256）。
- 3枚の幅の比は 23 : 55 : 22。間の 6px の帯をつまむと変わる（1枚は最小 220）。高さは、画面の 70% と 800 の小さいほう以上。
- `details`（問題解説、提出時の commit、Markdown で表示、行コメント）は、どれも閉じて出す。
- 見出しの行 48、中身の余白 16。「閉じる」で `.grading-pane` に `is-collapsed` を付けると幅 46 の帯になり、見出しは縦書き、ボタンは「開く」。
- 回答の1行は 32（4 + 24 + 4）で、左に幅 42 の行番号（赤。押すとコメントを書ける）。空の行にも半角の空白を1つ入れる。
- 4列では縦に積み、帯は消える。1枚の高さは画面の 65% まで（8 刻み）で、あふれたら中で送る。

位置（3枚組の上端から）: 見出し +12、「閉じる」箱 +8、中身 箱 +64。

**前の回答があるとき**は、回答の見出しの枠（`.grading-answer-toolbar`）に、切り替えと、比べる回答を選ぶ欄を足し、行を差分にする。

```html
<!-- .grading-answer-actions の中 -->
<div class="grading-view-switch" role="group"><button aria-pressed="true">差分</button><button aria-pressed="false">今回の回答のみ</button></div>
<!-- .grading-answer-toolbar-top の次 -->
<div class="grading-compare-controls"><label class="grading-previous-picker">比較する回答 <select>…</select></label>
  <p class="grading-previous-meta"><span>過去 #1 · <span class="numeric">72 / 100</span> 点</span><time class="numeric">…</time></p></div>
<!-- 回答の見出しの枠の次 -->
<div class="grading-diff-filebar"><span>過去 #1 → 今回 #2</span><span class="grading-diff-stats"><b>+1</b><b>−1</b></span></div>
<div class="grading-answer-lines is-unified-diff">
  <button class="grading-diff-omitted">… 3 行を展開</button> <div class="grading-diff-hunk">@@ -1,3 +1,3 @@</div>
  <div class="grading-answer-line is-added"><div class="grading-line-source"><span class="grading-old-line-number"></span><button class="grading-line-number">2</button><span class="grading-current-marker">+</span><span class="grading-line-text">新しい行</span></div></div>
</div>  <!-- 減った行は is-removed。今の行番号を <span class="grading-empty-line-number"></span>、印を − にする -->
```

- 切り替えは 32 のボタンを2つつなげた形で、選んだ側は枠も地も赤、700。
- 差分の1行は、前の行番号 42、今の行番号 42、印 22、文。違いがなければ `<p class="grading-no-diff">` で知らせる。増えた行は地を塗らず、太字の「+」だけで示す。減った行は赤 11% の面と赤い「−」、区切り（`@@`）は赤 7% の面。
- 行のコメントは、`.grading-line-source` の次に `<div class="grading-line-history">`（`<small>` の行、`<br>`、`<strong>` の名前、文）か `<div class="grading-line-editor">`（`label`、`textarea`、副ボタン「コメントを破棄」）を足す。書きかけは、その中を `<button class="grading-line-draft"><strong>3 行目の下書き</strong><span>…</span></button>` にする。欄は 1px の線で囲み、余白 8（枠を含む）、左を 48（差分では 128）、右を 8 空ける。
- `.grading-line-source` には、保存したコメントがあれば `has-history`、書きかけがあれば `has-draft`（どちらも文に点線の下線）、選んでいれば `is-selected`（赤 16% の面と、左に 3px の赤い線）を付ける。
- 採点できない回答では、フォームの代わりに `<p class="grading-blocked">理由</p>`。添付があれば回答の下に `<section class="grading-attachments"><h3>添付ログ</h3>（7.11 の一覧）</section>`。
- 採点履歴の行コメントは `<details class="grading-history-comments"><summary>行コメント 1 件</summary><ol><li><div class="grading-history-comment-head"><strong>1行目</strong><button class="button-secondary">削除</button></div><p>…</p></li></ol></details>`。削除済みは `<p class="grading-history-comment-deleted">`。

差分のときの位置（3枚組の上端から）: 見出しの枠 +64（高さ 176）、切り替え 箱 +88（32）、選ぶ欄 箱 +192（32）、版の行 箱 +240（40）、区切り 箱 +280（40）、1行目 箱 +320 から 32 ごと。

## 11. 幅ごとの変化

| 幅 | 変わること |
|---|---|
| 1440 以上 | 問題一覧の得点が1列になり、問題名が1列広がる |
| 1399 以下 | ヘッダーが変わる（7.2。1120、860 でも）。ロゴが 125px |
| 1360 以下 | 「問題ID / 状態」が「状態」になる。運営の「REGALIA ADMIN」が消える |
| 1000 以下 | 8列。回答欄が問題文の下に来て、画面に張り付かない。運営のメニューが本文の上の1行になる |
| 760 以下 | 4列。間と左右の余白が 16。題の上下が 32・24。一覧の行が縦に積まれ、問題ナビが横の帯になり、問題の題が 20px になる（9章）。入力欄が 280 から |
| 650 以下 | 運営の名前が消え、節の間が 40、線の下が 15 になる。採点の絞り込みが1段になる |
| 480 以下 | 確認の窓の余白が 24 になる |

## 12. 例外

決まりから外れる所は次のとおりで、付録A の CSS もこのとおりに描く。**新しい画面の手本にしない。**

| 所 | 実物 | 外れる決まり |
|---|---|---|
| 8章の見出し、コード、数式。運営の `code` | 24 / 18 / 14 / 19.36px など | 文字は5種類。本文とコードの中だけの段 |
| コードの配色、チームの色の札 | GitHub の配色、チームごとの色 | 白、黒、赤だけ。中身が持つ色 |
| 未読の点 | 8px の円 | 角を丸めない。記号として |
| 「回答」の見出し | 問題文が見出し（h2）で始まらないとき 1.5px 下げる | 8px の刻み。書体の違う本文と下端を合わせるため |

次の箱は、上端か下端が 8 の倍数にない。中身から高さが決まるか、行の中央に浮いているもので、下に続くものの位置は動かさない: 項目が4つの絞り込みのメニュー（204）、残り20分未満の時計の赤い面（y=4、760px 以下は 16）、未読の点、メニューボタンの3本線、チームの色の札（34）、採点の3枚組（画面の 70%）、数式の分数の線。

実物の画面がない所（13章）では、次の高さも 8 の倍数にない。2 余る: 提出の確認の窓の中の回答、選んだ回答の添付の1件（50）、文が2行になった窓のボタン（50）。4 余る: 送る前の添付を開いたとき、4列で「絞り込みを解除」が出たときの帯（52）。採点履歴の行コメントは開くとずれる。

## 13. 未確認

次は実物の画面がなく、今の実装の CSS を同じ骨組みに当てた画面と比べて一致しただけ。

- 参加者: 時計の区分、日付の2行、残り20分未満、読み込み中とエラーの囲み、下書きの印と選択、プレビュー、文字数の超過、入力のヒント、ログの作成欄と添付済みの一覧、ファイルを持ち込んだときの枠、再展開の履歴、選んだ回答の表示、確認の窓、画像の拡大、同率の順位、絞り込みの解除、デモの表示
- 運営: 保存したコメントと書きかけ、採点履歴の行コメント、省いた行の展開、違いのない差分、添付ログ、採点できない理由、畳んだ3枚組、再展開の履歴とイベント、確認の窓
- 1440・1200・900・700・375 のほかの画面幅、問題ナビと絞り込みのほかのホバー、キーボードの枠

次は、どの画面とも比べていない。

- 角をつまんで大きさを変える動きと、明暗や窓の開け閉めの動作。付録A のスクリプトには入っていない
- Mermaid の flowchart 以外の図の色
- macOS の Chromium 以外のブラウザ。Windows と Android では、`--mono` の中の日本語とスクロールバーの幅が変わる
- 運営の競技設定に開発のときだけ出る、競技状態の切り替え。この文書には書いていない

**決まりがない。** 次は実物にも実装にも形がない。要るときは作らず、使う人に聞く。

- フォームの欄ごとのエラー（置く場所、枠の色）と、使えない欄の見た目（いまはブラウザの既定）
- 参加者のフォームで、送った結果を知らせる文の見た目
- 長い一覧のページ送り、並べ替えの印、1行で済む絞り込み
- 動き。いまあるのは、編集とプレビューの切り替え 0.15 秒、大きさを変えるつまみ 0.12 秒、入力のヒントの出入り 0.2 秒だけ
- 新しく浮かせる部品の重なりの順（いまの値は7章の頭）
- 運営の部品（事実の一覧、取り消せない操作の節、操作の結果の行）を参加者サイトで使ってよいか。値の横に置くコピーのボタン

## 付録A. CSS、スクリプト、アイコン

読まなくてよい。AGENTS.md の手順で取り出す。名前の付いた枠が、その名前のファイルになり、同じ名前の枠は出てくる順につながる。`design.css` は 3章の変数の枠と A.1 で1本になり、どのページにもそのまま読み込める。

### A.1 design.css（3章の続き）

```css design.css
* { box-sizing: border-box; }  /* 擬似要素には効かない。::after の枠線は外に足される */
html { color-scheme: light; scrollbar-gutter: stable; scroll-behavior: smooth; }
html[data-theme="dark"] { color-scheme: dark; }
body {
  margin: 0; background: var(--paper); color: var(--ink);
  font: 400 var(--type-body)/var(--leading-body) var(--sans-id); text-underline-offset: 4px;
}
a { color: inherit; text-decoration: none; }
button, input, select, textarea { font: inherit; }
button { color: inherit; cursor: pointer; }
small { font-size: var(--type-caption); }
textarea {
  width: 100%; min-height: 240px; padding: 23px 24px; border: 1px solid var(--ink); border-radius: 0;
  background: var(--paper); color: var(--ink); resize: vertical;
}
textarea::placeholder { color: var(--ink); }
select { border: 1px solid var(--line-light); border-radius: 0; background: var(--paper); color: var(--ink); }
.numeric { font-family: var(--mono); font-variant-numeric: tabular-nums; }
.data-table td :is(small, .numeric),
:is(.deployment-limit, .deployment-list, .answer-cooldown, .admin-lead, .grading-detail-meta, .grading-history) .numeric {
  line-height: 0;
}  /* 別の書体や小さい字が、行を高くしないように */
.visually-hidden {
  position: absolute; width: 1px; height: 1px; margin: -1px; padding: 0; border: 0; overflow: hidden;
  clip: rect(0 0 0 0); white-space: nowrap;
}
@media (max-width: 760px) { textarea { min-height: 280px; } }
@media (prefers-reduced-motion: reduce) {
  *, *::before, *::after { scroll-behavior: auto !important; transition: none !important; }
}

main {
  max-width: var(--page-max-width); margin: 0 auto; padding: 0 var(--page-gutter) 96px; container-type: inline-size;
}

@media (forced-colors: active) {
  .data-table :is(th, td), .markdown :is(th, td), .admin-header, .admin-nav { border-bottom: 1px solid; }
  .markdown > .is-figure img, .markdown > .mermaid-diagram.is-figure { border-block: 1px solid; }
}

::selection {
  background: color-mix(in srgb, var(--accent-interactive) 99%, transparent); color: var(--accent-interactive-text);
}
.ranking-row.is-team ::selection {
  background: color-mix(in srgb, var(--accent-interactive-text) 99%, transparent); color: var(--accent-interactive);
}

/* 下線の位置は文字の下 4px。12px の文字が並ぶ所とヘッダーは 3px */
:is(
  .header-account, .theme-toggle, .column-filter, .problem-rail, .mobile-menu, .answer-attachment-list,
  .grading-card-link, .admin-summary-card, .grading-diff-omitted, .grading-history-comments > summary
) {
  text-underline-offset: 3px;
}
/* ホバーとフォーカス: 赤と下線 */
:is(
  .header-account a, .theme-toggle, .column-filter summary, .problem-rail-label, .linked-page-heading a,
  .filter-reset, .admin-nav a, .admin-back, .grading-diff-omitted
):is(:hover, :focus-visible) {
  color: var(--accent); text-decoration: underline;
}
a.problem-row:is(:hover, :focus-visible) .problem-title-text { color: var(--accent); text-decoration: underline 1px; }
.problem-rail-group > a:is(:hover, :focus-visible) .rail-title,
.grading-card-link:is(:hover, :focus-visible) > strong,
.answer-attachment-list summary:is(:hover, :focus-visible) > span {
  color: var(--accent); text-decoration: underline;
}
/* ホバーとフォーカス: 下線だけ */
.competition-clock:is(:hover, :focus-visible) .clock-left, .mobile-menu nav :is(a, button):is(:hover, :focus-visible),
.admin-header .brand:is(:hover, :focus-visible) .brand-name,
.admin-summary-card:is(:hover, :focus-visible) .admin-summary-footer,
.grading-history-comments > summary:is(:hover, :focus-visible) {
  text-decoration: underline;
}
/* 現在地と、効いている絞り込み */
:is(.header-account, .mobile-menu nav) [aria-current="page"],
:is(.header-account, .simple-header-nav, .mobile-menu nav) a.is-current-section,
.admin-nav [aria-current="page"]:not(:hover, :focus-visible), .column-filter summary.is-filtered {
  font-weight: 700; text-decoration: underline 2px;
}
.admin-nav [aria-current="page"] { font-weight: 700; }
.table-tools .filter-reset:is(:hover, :focus-visible) { text-decoration-thickness: 2px; }
/* キーボードの枠 */
:focus-visible { outline: 2px solid var(--accent); outline-offset: 3px; }
:is(textarea, .answer-actions button):focus-visible { outline-width: 3px; }
:is(a.problem-row, .problem-rail a, .column-filter summary, .mobile-menu :is(summary, a, button)):focus-visible {
  outline-offset: -2px;
}
.problem-rail a:focus-visible { outline-color: var(--ink); }
.simple-header-nav a:focus-visible { outline-offset: 6px; }
.filter-reset:focus-visible { outline-offset: 4px; }
:is(.column-filter input, .answer-preview-switch, .grading-view-switch button):focus-visible { outline-offset: 2px; }
.answer-resizer:focus-visible { outline-offset: 1px; }
button:disabled { cursor: not-allowed; opacity: 0.45; }

.site-frame { display: flex; flex-direction: column; min-height: 100dvh; }
.site-frame > main, .site-frame > .site-footer { width: 100%; }  /* 自動の余白で縮まないように */
.site-frame > .site-footer { flex: none; margin-top: auto; }
.site-footer {
  display: flex; align-items: center; justify-content: space-between; max-width: var(--page-max-width);
  min-height: 64px; margin: 0 auto; padding: 0 var(--page-gutter);
  font: 400 var(--type-caption)/var(--leading-body) var(--mono); letter-spacing: 0.1em;
}

.brand { display: flex; align-items: center; gap: 12px; }
.brand-logo { display: block; flex: none; width: 128px; }
.brand-logo-image { display: block; width: 100%; height: auto; transform: translate(-1.75%, -8%); }
html[data-theme="dark"] .brand-logo-for-light, html:not([data-theme="dark"]) .brand-logo-for-dark { display: none; }
.brand:is(:hover, :focus-visible) .brand-logo { box-shadow: inset 0 -1px currentColor; }
@media (max-width: 1399px) { .brand-logo { width: 125px; } }
@media (max-width: 760px) { .brand-logo { width: min(128px, 100%); } }

.competition-header {
  display: grid; column-gap: var(--grid-gutter);
  grid-template: var(--header-height) /
    repeat(10, minmax(0, 1fr)) minmax(calc((100% - 11 * var(--grid-gutter)) / 6 + var(--grid-gutter)), auto);
  width: min(100%, var(--page-max-width)); margin-inline: auto; padding-inline: var(--page-gutter);
}
.competition-header > .brand { grid-column: 1 / span 2; }
.header-performance, .simple-header-nav {
  grid-column: 3 / span 8; display: flex; gap: var(--grid-gutter); min-width: 0;
}

.header-ranking {
  flex: 0 1 300px; display: grid; grid-template-columns: 40px minmax(0, 1fr); align-items: center; min-width: 0;
}
.header-ranking-label { font-weight: 500; line-height: var(--leading-caption); white-space: nowrap; }
.header-neighbors { display: flex; align-items: center; gap: 12px; }
.header-neighbors > span { display: grid; width: 42px; min-width: 0; }
.header-neighbors small { font-weight: 500; line-height: var(--leading-caption); }
.header-neighbors b { font: 500 var(--type-caption)/var(--leading-body) var(--mono); white-space: nowrap; }
.header-neighbors > .is-team { flex: none; width: auto; min-width: 100px; color: var(--accent); }
.is-team small { font-weight: 700; }
.header-neighbors > .is-team b {
  display: flex; align-items: baseline; gap: 4px; font-size: var(--type-lead); font-weight: 700;
}
.header-neighbors em { font: 500 var(--type-caption)/var(--leading-body) var(--mono); }
.header-neighbors > .is-tie { width: 88px; padding-left: 12px; border-left: 1px solid var(--line-light); }
.is-tie small { color: var(--accent); font-weight: 600; white-space: nowrap; }
.header-neighbors > .is-tie b { font-family: var(--sans-id); }

/* デモのときだけ: 順位を右クリックすると出る、見せ方のメニュー */
.header-ranking-menu {
  position: fixed; z-index: 90; display: grid; min-width: 264px; padding: 8px 0; background: var(--inverse);
  color: #ffffff;
}
.header-ranking-menu-label { margin: 0; padding: 0 16px; font-size: var(--type-caption); font-weight: 700; }
.header-ranking-menu button {
  display: flex; align-items: center; gap: 8px; min-height: 40px; padding: 0 16px; border: 0; background: transparent;
  font-weight: 600; text-align: left;
}
.header-ranking-menu button::before { content: "○" / ""; width: 1em; font-family: var(--mono); }
.header-ranking-menu button[aria-checked="true"]::before { content: "●" / ""; }
.header-ranking-menu button:is(:hover, :focus-visible) { text-decoration: underline; }
.header-ranking-menu button:focus-visible { outline: 2px solid #ffffff; outline-offset: -4px; }

.header-account {
  flex: 1 1 auto; display: flex; align-items: center; justify-content: flex-end; gap: 16px; min-width: 0;
  font-weight: 600; white-space: nowrap;
}
.notification-dot { flex: none; width: 8px; height: 8px; border-radius: 50%; background: var(--accent); }
.theme-toggle {
  flex: none; padding: 7px 8px; border: 1px solid currentColor; background: transparent;
  font-size: var(--type-caption); font-weight: 600; white-space: nowrap;
}

.competition-clock {
  grid-column: 11; grid-row: 1; display: flex; align-items: center; justify-content: flex-end; gap: 8px;
  white-space: nowrap; font-variant-numeric: tabular-nums;
}
.clock-name {
  width: min-content; font-size: var(--type-caption); font-weight: 600; line-height: var(--leading-caption);
  text-align: right; white-space: normal; word-break: keep-all;
}
.clock-name.is-demo { color: var(--accent); font-weight: 700; }
.clock-left { font: 500 var(--type-title)/var(--leading-title) var(--mono); letter-spacing: -0.04em; }
.clock-side { display: grid; margin-left: -4px; font-size: var(--type-caption); line-height: var(--leading-caption); }
.clock-seconds { font: 500 var(--type-body)/var(--leading-caption) var(--mono); }
.clock-until.is-stacked { width: min-content; white-space: normal; word-break: keep-all; }
.is-last-call .clock-left {
  margin-inline: -4px; padding-inline: 4px; background: var(--accent); color: var(--accent-interactive-text);
  font-weight: 700;
}
.is-last-call .clock-seconds { color: var(--accent); font-weight: 700; }

.mobile-menu { display: none; grid-row: 1; position: relative; z-index: 60; justify-self: end; }
.mobile-menu summary {
  display: grid; place-items: center; width: 56px; height: var(--header-height); cursor: pointer; list-style: none;
}
.mobile-menu summary::-webkit-details-marker { display: none; }
.mobile-menu summary > span {
  width: 20px; height: 2px; background: var(--ink); box-shadow: 0 -6px var(--ink), 0 6px var(--ink);
}  /* 3本線 */
.mobile-menu nav {
  position: absolute; top: var(--header-height); right: 0; display: grid; width: 216px; background: var(--inverse);
  color: #ffffff;
}
.mobile-menu nav > * { padding: 16px; font-size: var(--type-caption); font-weight: 500; overflow-wrap: anywhere; }
.mobile-menu nav .mobile-menu-primary { display: none; }

/* お知らせと設定 */
.competition-header { position: relative; }
.header-tools { grid-column: 3 / span 8; grid-row: 1; justify-self: end; display: flex; }
.header-performance, .simple-header-nav { grid-row: 1; margin-right: calc(80px + 16px); }
.popover-trigger {
  position: relative; display: grid; place-items: center; width: 40px; height: var(--header-height); cursor: pointer;
  list-style: none;
}
.popover-trigger::-webkit-details-marker { display: none; }
.popover-trigger svg.ui-icon { width: 24px; height: 24px; }
.popover-trigger .notification-dot { position: absolute; top: 8px; right: 8px; }
.popover[open] > .popover-trigger { box-shadow: inset 0 -2px var(--ink); }
.popover-trigger:focus-visible, .popover-row:focus-visible { outline: 2px solid var(--accent); outline-offset: -2px; }
.popover-panel {
  position: absolute; z-index: 70; top: var(--header-height); right: var(--page-gutter);
  width: min(360px, 100% - 2 * var(--page-gutter)); max-height: calc(100vh - var(--header-height) - 16px);
  overflow-y: auto; border: 1px solid var(--ink); background: var(--paper); text-align: left;
}
.popover-section + .popover-section { border-top: 1px solid var(--line-light); }
.popover-heading {
  margin: 0; padding: 12px 16px 4px; font-size: var(--type-caption); font-weight: 700;
  line-height: var(--leading-caption); overflow-wrap: anywhere;
}
.popover-row {
  display: flex; align-items: center; gap: 8px; width: 100%; min-height: 48px; margin: 0; padding: 12px 16px; border: 0;
  background: none; font-weight: 500; line-height: var(--leading-body); text-align: left; overflow-wrap: anywhere;
}
a.popover-row, button.popover-row { cursor: pointer; }
a.popover-row:hover, button.popover-row:not(:disabled):hover { text-decoration: underline; }
.popover-row small { display: block; font-size: var(--type-caption); font-weight: 400; line-height: var(--leading-caption); }
.notice-row { align-items: baseline; }
.notice-mark { flex: none; width: 8px; }
.notice-mark .notification-dot { display: block; }
.is-unread { font-weight: 700; }
.notice-all { text-decoration: underline; }
.push-switch { justify-content: space-between; }
.push-switch:disabled b { color: var(--disabled); }
.theme-choice::before { content: "○" / ""; width: 1em; font-family: var(--mono); }
.theme-choice[aria-pressed="true"] { font-weight: 700; }
.theme-choice[aria-pressed="true"]::before { content: "●" / ""; }

@media (max-width: 1399px) {
  .competition-header {
    grid-template-columns:
      repeat(9, minmax(0, 1fr)) minmax(calc((100% - 11 * var(--grid-gutter)) / 6 + var(--grid-gutter)), auto)
      minmax(0, 1fr);
  }
  .header-performance, .simple-header-nav, .header-tools { grid-column: 3 / span 7; }
  .header-ranking { flex-basis: 320px; }
  .header-account .header-nav-secondary { display: none; }
  .competition-clock { grid-column: 10; }
  .mobile-menu { display: block; grid-column: -2; }
}
@media (max-width: 1120px) { .header-account { display: none; } }
@media (max-width: 1000px) {
  .competition-header {
    grid-template-columns:
      repeat(5, minmax(0, 1fr)) minmax(calc((100% - 7 * var(--grid-gutter)) / 4 + var(--grid-gutter)), auto)
      minmax(0, 1fr);
  }
  .header-performance { grid-column: 3 / span 3; }
  .competition-clock { grid-column: 6 / span 2; }
  .mobile-menu { grid-column: 8; }
  .header-tools { grid-column: 8; margin-right: 56px; }
  .header-performance, .simple-header-nav { margin-right: 0; }
  .competition-clock { margin-right: 48px; }
}
@media (max-width: 1000px) { .header-performance { display: none; } }
@media (max-width: 760px) {
  .competition-header { grid-template-columns: minmax(0, 1fr) auto 120px; column-gap: 8px; }
  .competition-header > .brand { grid-column: 1; }
  .competition-clock {
    grid-column: 2; flex-direction: column; align-items: flex-end; justify-content: center; gap: 0;
  }
  .clock-name { width: auto; white-space: nowrap; }
  .clock-left { line-height: 32px; }
  .clock-until, .competition-clock:not(.is-final) .clock-side { display: none; }
  .competition-clock.is-final {
    display: grid; grid-template-columns: auto auto; justify-content: end; align-content: center;
    align-items: baseline; column-gap: 4px;
  }
  .is-final .clock-name { grid-column: 1 / -1; justify-self: end; }
  .is-final .clock-side { margin: 0; }
  .mobile-menu { grid-column: 3; }
  .mobile-menu summary { width: 40px; }
  .header-tools { grid-column: 3; justify-self: start; margin-right: 0; }
  .competition-clock { margin-right: 0; }
  .mobile-menu nav { width: 170px; }
  .mobile-menu nav .mobile-menu-primary { display: block; }
}

.guide-switch {
  display: flex; align-items: center; gap: 24px; height: 48px; font-size: var(--type-body); font-weight: 600;
}
.guide-switch a { line-height: var(--leading-body); }
.guide-switch a:hover { text-decoration: underline; text-underline-offset: 4px; }
.guide-switch a[aria-current="page"] {
  font-weight: 700; text-decoration: underline; text-decoration-thickness: 2px; text-underline-offset: 4px;
}
div.workspace { padding-top: 0; }

.admin-header {
  display: flex; align-items: center; justify-content: space-between; width: min(100%, var(--page-max-width));
  height: var(--header-height); margin-inline: auto; padding-inline: var(--page-gutter);
  box-shadow: inset 0 -1px var(--ink);
}
.admin-header .theme-toggle { padding-block: 3px; }

.page-title { margin: 0; font: 700 var(--type-title)/var(--leading-title) var(--sans-id); letter-spacing: -0.04em; }
.workspace > .page-title { padding: 48px 0 32px; }
.workspace > .page-title + *, .workspace > .page-title + .markdown > :first-child { margin-top: 0; }
.linked-page-heading {
  position: relative; display: grid; grid-template-columns: repeat(var(--grid-columns), minmax(0, 1fr));
  gap: 16px var(--grid-gutter); align-items: end; padding: 48px 0 32px;
}
.linked-page-heading h1 { grid-column: 1 / span 8; }
.linked-page-heading p {
  grid-column: 9 / -1; margin: 0; font-size: var(--type-caption); line-height: var(--leading-caption);
}
.linked-page-heading a {
  position: absolute; top: 16px; left: 0; font-size: var(--type-caption); font-weight: 600;
  text-decoration: underline;
}
@media (max-width: 760px) {
  .workspace > .page-title { padding: 32px 0 24px; }
  .linked-page-heading { grid-template-columns: minmax(0, 1fr); padding: 32px 0 24px; }
  .linked-page-heading :is(h1, p) { grid-column: 1; }
  .linked-page-heading p { max-width: calc(100% - 7 * var(--grid-gutter)); }
}

.admin-app .admin-header { width: 100%; max-width: var(--admin-max-width); margin: 0; }
.brand-name { font-size: var(--type-lead); font-weight: 700; letter-spacing: -0.05em; }
.brand-edition {
  padding-left: 12px; font-size: var(--type-caption); font-weight: 600; line-height: var(--leading-caption);
  letter-spacing: 0.1em;
}
.admin-header .actions { display: flex; align-items: center; gap: 16px; margin: 0; font-size: var(--type-caption); }
.admin-header .actions > span { font-weight: 600; }
.admin-header .actions > .button-secondary { padding: 0 12px; }

.admin-shell {
  display: grid; grid-template-columns: repeat(12, minmax(0, 1fr)); column-gap: var(--grid-gutter);
  max-width: var(--admin-max-width); padding: 0 var(--page-gutter);
}
.admin-nav {
  grid-column: 1 / span 2; align-self: start; display: flex; flex-direction: column; padding: 48px 0;
  font-size: var(--type-caption);
}
.admin-nav-heading { margin: 0 0 8px; font-family: var(--mono); letter-spacing: 0.08em; }
.admin-nav a { padding: 8px 0; font-weight: 600; }
.admin-shell > .workspace {
  grid-column: 3 / -1; width: 100%; min-width: 0; max-width: none; margin: 0; padding: 48px 0 96px;
}
@media (min-width: 1001px) { .admin-shell > .workspace { --grid-columns: 10; } }

.admin-page-header { position: relative; margin: 0 0 32px; }
.admin-page-header h1 {
  margin: 0 0 8px; font: 700 var(--type-title)/var(--leading-title) var(--sans-id); letter-spacing: -0.04em;
}
.admin-back {
  position: absolute; top: -32px; left: 0; font-size: var(--type-caption); font-weight: 600;
  line-height: var(--leading-caption); text-decoration: underline;
}
.admin-lead { max-width: var(--span-8); margin: 0; }
.admin-page-actions { display: flex; flex-wrap: wrap; gap: 16px 12px; margin-top: 24px; }
.admin-status { margin: -8px 0 24px; font-weight: 600; }

@media (max-width: 1360px) { .brand-edition { display: none; } }
@media (max-width: 1000px) {
  .admin-shell { display: block; }
  .admin-nav {
    flex-direction: row; gap: var(--grid-gutter); padding: 8px 0; overflow-x: auto;
    box-shadow: inset 0 -1px var(--line-light); scrollbar-width: thin;
  }
  .admin-nav-heading { display: none; }
  .admin-nav a { white-space: nowrap; }
  .admin-shell > .workspace { padding: 32px 0 64px; }
  .admin-back { top: -24px; }
}
@media (max-width: 650px) {
  .admin-header .actions { gap: 8px; }
  .admin-header .actions > span { display: none; }
}

.admin-app { min-height: 100vh; }
.admin-app > .workspace { padding-top: 48px; }

.button-primary {
  display: flex; align-items: center; justify-content: center; width: 100%; border: 0; background: var(--inverse);
  color: #ffffff;
}
.button-secondary { min-height: 32px; border: 1px solid var(--ink); background: var(--paper); }
.button-primary:hover { background: var(--accent-interactive); color: var(--accent-interactive-text); }
.button-secondary:hover { background: var(--inverse); color: #ffffff; }
:is(.button-primary, .button-secondary):is(:hover, :focus-visible) { text-decoration: underline; }
.actions { display: flex; flex-wrap: wrap; align-items: center; gap: 16px; margin: 24px 0; }
:is(.actions, .form-grid) > .button-primary { width: auto; min-height: 48px; padding: 0 24px; }

.form-grid { display: grid; gap: 24px; max-width: var(--span-6); margin: 24px 0; }
.form-grid label { display: grid; gap: 8px; font-weight: 500; }
.form-grid :is(input, select, textarea) {
  min-width: 0; padding: 11px 12px; border: 1px solid var(--ink); background: var(--paper); color: var(--ink);
}
.form-grid :is(input, select) { height: 48px; }
.form-grid textarea { min-height: 160px; font-family: var(--sans-read); }
.form-grid > p[role="status"]:empty { display: none; }  /* 空の行が間隔を1つ増やすのを防ぐ */

.state-message { margin: 24px 0; padding: 23px; border: 1px solid var(--ink); }
.error-message { border-color: var(--accent); color: var(--accent); }

.table-scroll { overflow-x: auto; }
.data-table { width: 100%; margin: 24px 0; border-collapse: collapse; text-align: left; }
.data-table :is(th, td) {
  height: 40px; padding: 0 calc(var(--grid-gutter) / 2); box-shadow: inset 0 -1px var(--line-light);
  vertical-align: middle;
}
.data-table :is(th, td):first-child { padding-left: 0; }
.data-table :is(th, td):last-child { padding-right: 0; }
.data-table th { font-size: var(--type-caption); font-weight: 500; }
.data-table td { padding-block: 8px; }
.data-table a { text-decoration: underline; }

.confirmation-dialog {
  width: min(460px, calc(100vw - 32px)); max-height: min(80vh, 640px); margin: auto; padding: 28px 32px 31px;
  overflow: auto; border: 1px solid var(--line-light); border-top: 4px solid var(--accent); background: var(--paper);
  color: var(--ink);
}
.confirmation-dialog::backdrop { background: rgb(10 13 20 / 55%); }
.confirmation-dialog-eyebrow {
  margin: 0 0 8px; color: var(--accent); font-size: var(--type-caption); font-weight: 700; letter-spacing: 0.12em;
}
.confirmation-dialog > h2 { margin: 0 0 16px; font-size: var(--type-lead); }
.confirmation-dialog-message { margin: 0; white-space: pre-line; overflow-wrap: anywhere; }
.confirmation-dialog-note { margin: 8px 0 0; font-size: var(--type-caption); }
.confirmation-dialog-actions {
  display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 12px; margin-top: 32px;
}
.answer-confirm-dialog { width: min(760px, calc(100vw - 32px)); }
.answer-confirm-dialog > h2 { outline: none; }
.answer-confirm-preview {
  max-height: min(55vh, 520px); margin: 12px 0; padding: 16px; overflow: auto; border: 1px solid var(--line-light);
}
.answer-confirm-dialog > h3 { margin: 12px 0 8px; font-size: var(--type-body); }
@media (max-width: 480px) { .confirmation-dialog { padding: 20px 24px 23px; } }

.attachment-list { display: grid; gap: 8px; margin: 0; padding: 0; list-style: none; }
.attachment-list li {
  display: grid; grid-template-columns: minmax(0, 1fr) auto; align-items: start; gap: 8px; padding: 7px 12px;
  border: 1px solid var(--line-light);
}
.attachment-list summary { min-height: 32px; padding-top: 4px; line-height: var(--leading-body); cursor: pointer; }
.attachment-list summary :is(.attachment-name, small) { line-height: 0; }
.attachment-name { margin-right: 8px; font-family: var(--mono); overflow-wrap: anywhere; }
.attachment-content {
  max-height: 360px; margin: 8px 0 0; padding: 11px 12px; overflow: auto; border: 1px solid var(--line-light);
  font: 400 var(--type-caption)/var(--leading-caption) var(--mono); white-space: pre-wrap; overflow-wrap: anywhere;
}
:is(.attachment-download, .answer-attachment-remove) {
  display: grid; place-items: center; flex: none; width: 32px; height: 32px; padding: 0;
  border: 1px solid transparent; background: transparent;
}
:is(.attachment-download, .answer-attachment-remove):is(:hover, :focus-visible) {
  border-color: var(--ink); outline: none;
}

.ui-icon { display: block; flex: none; width: 18px; height: 18px; }
:is(.answer-preview-option, .code-copy) .ui-icon { width: 16px; height: 16px; }

.markdown {
  --md-line: var(--leading-reading); font-family: var(--sans-read); line-height: var(--md-line);
  overflow-wrap: anywhere; text-underline-offset: auto;
}
.markdown > * { margin: 0 0 calc(var(--md-line) + var(--baseline-fill, 0px)); }
.markdown > :last-child { margin-bottom: var(--baseline-fill, 0px); }
.markdown .is-justified { text-align: justify; }
.markdown li :is(pre, table) { text-align: left; }

.markdown :is(h1, h2, h3, h4) {
  margin: var(--md-line) 0 var(--baseline-fill, 0px); font-family: var(--sans-id); font-weight: 700;
  line-height: var(--md-line);
}
.markdown h1 { font-size: 1.5em; letter-spacing: -0.02em; }
.markdown h2 { font-size: 1.25em; }
.markdown h3 { font-size: 1.125em; font-weight: 600; }
.markdown h4 { font-size: 1em; font-weight: 600; }
.markdown .footnotes > :is(h2, h3, h4) { margin-top: 0; font-size: var(--type-caption); }
.admin-panel .markdown h1 { font-size: 1.25em; }
.admin-panel .markdown h2 { font-size: 1.125em; }
.admin-panel .markdown h3 { font-size: 1.0625em; }
:is(.reading-copy, .notice-entry, .answer-preview, .answer-confirm-preview, .admin-panel) .markdown > :first-child {
  margin-top: 0;
}

.markdown a { color: var(--accent); text-decoration: underline; }
.markdown :is(ul, ol) { padding-left: var(--grid-gutter); }
.markdown li, .markdown li > p, .markdown :is(ul, ol) :is(ul, ol) { margin: 0; }
.markdown .contains-task-list { padding-left: 0; list-style: none; }
.markdown .task-list-item input { margin: 0 8px 0 0; accent-color: var(--ink); }
.markdown blockquote { padding-left: var(--grid-gutter); border-left: 3px solid var(--accent); }
.markdown blockquote > * { margin: 0 0 var(--md-line); }
.markdown blockquote > :last-child { margin-bottom: 0; }
.markdown hr {
  height: var(--md-line); border: 0;
  background: linear-gradient(var(--line-light), var(--line-light)) left 0 top 15px / 100% 1px no-repeat;
}
.markdown .footnotes { font-size: var(--type-caption); }
.markdown > .katex-display { margin: 0 0 calc(var(--md-line) + var(--baseline-fill, 0px)); }
.markdown > .katex-display, .markdown .katex-display > .katex { text-align: left; }
.markdown .blocked-image { font-family: var(--mono); font-size: 0.875em; }

.markdown code { font-family: var(--mono); font-size: 0.875em; }
.markdown :is(sup, sub) { font-size: var(--type-caption); }
.markdown :is(:not(pre) > code, sup, sub) { line-height: 0; }
.markdown pre {
  padding: 15px 16px; overflow: auto; border: 1px solid var(--ink); background: var(--paper); font-size: 0.875em;
  line-height: var(--leading-body);
}
.markdown pre code { display: block; font-size: inherit; }
html[data-theme="dark"] .markdown .shiki span { color: var(--shiki-dark) !important; }
.markdown .code-block { position: relative; }
.markdown .code-block > pre { margin: 0; }
.markdown .code-copy {
  position: absolute; top: 8px; right: 8px; display: grid; place-items: center; width: 32px; height: 32px; padding: 0;
  border: 1px solid var(--ink); background: var(--paper); opacity: 0;
}
.markdown .code-block:hover .code-copy, .markdown .code-copy:focus-visible { opacity: 1; }
.markdown .code-copy:is(:hover, :focus-visible) { background: var(--ink); color: var(--paper); }
@media (hover: none) { .markdown .code-copy { opacity: 1; } }

.markdown .markdown-table { overflow-x: auto; }
.markdown table { border-collapse: collapse; }
.markdown :is(th, td) {
  min-width: 96px; height: var(--md-line); padding: 0 calc(var(--grid-gutter) / 2); text-align: left;
  vertical-align: top; box-shadow: inset 0 -1px var(--line-light); overflow-wrap: break-word;
}
.markdown :is(th, td):first-child { padding-left: 0; }
.markdown th { font-size: var(--type-caption); font-weight: 500; }
.markdown .is-measured :is(th, td) { min-width: 0; }
.markdown .is-on-grid { table-layout: fixed; }
.markdown .is-on-grid :is(th, td) { min-width: 0; padding: 0 var(--grid-gutter) 0 0; }
.markdown .is-on-grid :is(th, td):last-child { padding-right: 0; }

.markdown img { max-width: 100%; cursor: zoom-in; }
.markdown .grid-figure {
  display: block; width: calc(var(--figure-columns) * var(--col) + (var(--figure-columns) - 1) * var(--grid-gutter));
  max-width: 100%; height: auto; aspect-ratio: var(--figure-ratio); object-fit: contain; object-position: left top;
}
.markdown .mermaid-diagram.grid-figure { aspect-ratio: auto; overflow-x: auto; }
.markdown .mermaid-source { margin: 0; background: none; }
.markdown .is-rendered .mermaid-source { display: none; }
.markdown .mermaid-output svg {
  display: block; width: var(--drawing-width); max-width: 100% !important; height: auto; cursor: zoom-in;
}
.markdown > .is-figure { margin-bottom: var(--md-line); user-select: none; }
.markdown > .is-figure:last-child { margin-bottom: 0; }
.markdown > .is-figure img, .markdown > .mermaid-diagram.is-figure {
  box-sizing: content-box; padding-block: calc((var(--md-line) + var(--baseline-fill, 0px)) / 2);
  background:
    linear-gradient(var(--line-light), var(--line-light)) left 0 top 7px / 100% 1px no-repeat,
    linear-gradient(var(--line-light), var(--line-light)) left 0 bottom 8px / 100% 1px no-repeat;
}

.image-viewer {
  max-width: 96vw; max-height: 96vh; padding: 0; border: 0; background: transparent; overflow: visible;
}
.image-viewer::backdrop { background: rgb(0 0 0 / 80%); }
/* 透明な画像のために、暗い表示でも白 */
.image-viewer img {
  display: block; max-width: 96vw; max-height: 90vh; object-fit: contain; background: #ffffff; cursor: zoom-out;
}
.image-viewer-diagram { padding: 24px; background: var(--paper); cursor: zoom-out; }
.image-viewer-diagram svg {
  display: block; width: min(90vw, 1600px); max-width: none !important; height: auto; max-height: 86vh;
}
.image-viewer-close {
  position: fixed; top: 16px; right: 16px; display: grid; place-items: center; width: 40px; height: 40px; padding: 0;
  border: 1px solid #ffffff; background: #1d1d1d; color: #ffffff;
}
.image-viewer-close:is(:hover, :focus-visible) { outline: 2px solid #ffffff; outline-offset: 2px; }

.problem-table { margin-top: 64px; }
.problem-table:first-of-type { margin-top: 0; }
.problem-day-heading { padding-bottom: 32px; }
.problem-table:first-of-type .problem-day-heading { padding-top: 48px; }

.problem-row {
  display: grid; grid-template-columns: repeat(var(--grid-columns), minmax(0, 1fr)); column-gap: var(--grid-gutter);
  border-bottom: var(--table-rule);
}
.problem-row > :nth-child(1) { grid-column: 1; }
.problem-row > :nth-child(2) { grid-column: 2 / span 2; }
.problem-row > :nth-child(3) { grid-column: 4 / span 2; }
.problem-row > :nth-child(4) { grid-column: 6 / -1; }
@media (min-width: 1440px) {
  .problem-row > :nth-child(2) { grid-column: 2; }
  .problem-row > :nth-child(3) { grid-column: 3 / span 2; }
  .problem-row > :nth-child(4) { grid-column: 5 / -1; }
}

.problem-heading { height: var(--table-header-height); font-size: var(--type-caption); font-weight: 500; }
.problem-heading > span { display: flex; align-items: center; }
.problem-heading > .problem-heading-filter { position: relative; display: block; }
.column-filter { height: 100%; }
.column-filter summary {
  display: flex; align-items: center; gap: 8px; height: 100%; cursor: pointer; list-style: none; white-space: nowrap;
}
.column-filter summary::-webkit-details-marker { display: none; }
.column-filter summary::after { content: "▾"; color: var(--accent); font-family: var(--mono); }
.column-filter[open] summary::after { content: "▴"; }
.filter-label-mobile { display: none; }
.column-filter-menu {
  position: absolute; z-index: 50; top: calc(100% + 1px); left: 0; width: 220px; max-height: 320px; padding: 16px;
  overflow-y: auto; background: var(--inverse); color: #ffffff; font-size: var(--type-body);
}
.column-filter-menu fieldset { display: grid; gap: 4px; min-width: 0; margin: 0; padding: 0; border: 0; }
.column-filter-menu legend { margin-bottom: 8px; font-weight: 700; }
.column-filter-menu label {
  display: flex; align-items: center; gap: 12px; min-height: 32px; padding: 4px 8px; cursor: pointer;
}
.column-filter-menu label:hover { background: #ffffff; color: var(--inverse); text-decoration: underline; }
.column-filter-menu input { flex: none; width: 18px; height: 18px; margin: 0; accent-color: var(--accent); }

a.problem-row { height: var(--table-row-height); padding-top: 16px; align-items: baseline; }
a.problem-row > * { display: flex; align-items: baseline; min-width: 0; }
.problem-id { overflow: hidden; }
.problem-id b { font-size: var(--type-lead); letter-spacing: -0.025em; }
a.problem-row > .problem-score { flex-direction: column; align-items: flex-start; font-family: var(--mono); }
.problem-score-value { display: flex; align-items: baseline; gap: 8px; }
.problem-score-value b { font-size: var(--type-lead); font-weight: 500; }
.problem-score-value small, .answer-closed-label { line-height: var(--leading-caption); white-space: nowrap; }
.problem-category { font-weight: 500; white-space: nowrap; }
.problem-title { font-size: var(--type-lead); font-weight: 800; }
.problem-title-text { min-width: 0; overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.answer-closed-label { flex: none; margin-right: 12px; font-weight: 600; letter-spacing: 0.08em; }
.answer-closed-label::before { content: "×"; margin-right: 4px; font-family: var(--mono); }

/* 状態の1行。問題ナビ（§8.2）も同じ見た目 */
:is(.problem-pending, .problem-cooldown-badge, .rail-pending, .rail-cooldown) {
  font: 700 var(--type-caption)/var(--leading-caption) var(--sans-id); white-space: nowrap;
}
:is(.problem-pending, .problem-cooldown-badge) { margin-top: -2px; }  /* 下の線より得点に近づける */
:is(.problem-cooldown-badge, .rail-cooldown) { color: var(--accent); }
:is(.problem-cooldown-badge, .rail-cooldown, .preview-cooldown) > b, .problem-cooldown > strong {
  margin: 0 2px; font-family: var(--mono); font-size: inherit; font-weight: 600; font-variant-numeric: tabular-nums;
}

.is-answer-closed { color: var(--disabled); }
a.problem-row.is-answer-closed:hover { color: var(--disabled-hover); }
.is-answer-closed :is(.problem-cooldown-badge, .rail-cooldown) { color: inherit; }

.table-tools { position: relative; z-index: 40; display: flex; justify-content: flex-end; height: 0; }
.filter-reset {
  min-height: 40px; margin-top: 48px; padding: 0; border: 0; background: transparent; font-weight: 600;
  text-decoration: underline;
}
.filter-reset::before { content: "×"; margin-right: 8px; color: var(--accent); font-family: var(--mono); }

@media (max-width: 1360px) {
  .filter-label-desktop { display: none; }
  .filter-label-mobile { display: inline; }
}
@media (max-width: 760px) {
  .problem-table:first-of-type .problem-day-heading { padding-top: 32px; }
  .problem-day-heading { padding-bottom: 24px; }
  .problem-heading { grid-template-columns: repeat(3, minmax(0, 1fr)); }
  .problem-heading > :nth-child(n) { grid-column: auto; }
  .problem-heading > :nth-child(4) { display: none; }
  .column-filter summary { gap: 4px; }
  .problem-heading-filter:nth-child(2) .column-filter-menu { left: 50%; transform: translateX(-50%); }
  .problem-heading-filter:nth-child(3) .column-filter-menu { right: 0; left: auto; }
  /* 112 = 上12 + 32 + 4 + 32 + 4 + 16 + 下11 + 線1 */
  a.problem-row {
    height: auto; grid-template: "id score" 32px "title title" 32px "category category" / minmax(0, 1fr) auto;
    gap: 4px 8px; padding: 12px 0 11px; line-height: 32px;
  }
  a.problem-row > .problem-id { grid-area: id; }
  a.problem-row > .problem-score { grid-area: score; flex-direction: row-reverse; align-items: baseline; gap: 8px; }
  a.problem-row > .problem-title { grid-area: title; }
  a.problem-row > .problem-category {
    grid-area: category; font-size: var(--type-caption); line-height: var(--leading-caption); white-space: normal;
    overflow-wrap: anywhere;
  }
  .problem-score-value small { line-height: inherit; }
  .answer-closed-label { line-height: 0; }
  :is(.problem-pending, .problem-cooldown-badge) { margin-top: 0; }
  .table-tools { height: auto; justify-content: flex-start; }
  .filter-reset { margin-top: 12px; }
}

.detail-layout {
  display: grid; grid-template-columns: repeat(var(--grid-columns), minmax(0, 1fr)); column-gap: var(--grid-gutter);
  padding-top: 48px;
}
.problem-rail { grid-column: 1 / span 2; position: relative; z-index: 5; }
.problem-content { grid-column: 3 / -1; min-width: 0; }
.problem-hero { padding-bottom: 32px; }
.problem-hero h1 {
  max-width: var(--span-8); margin: 0; font-size: var(--type-title); font-weight: 600;
  line-height: var(--leading-title); letter-spacing: -0.035em;
}
.problem-meta { display: flex; flex-wrap: wrap; align-items: baseline; margin: 8px 0 0; line-height: 32px; }
.problem-meta > * + *::before {
  content: ""; display: inline-block; width: 1px; height: 0.9em; margin: -4px 16px 0; background: var(--line-light);
  vertical-align: -0.1em;
}
.problem-score-summary { font-family: var(--mono); line-height: var(--leading-caption); white-space: nowrap; }
.problem-score-summary strong { margin-right: 8px; font-weight: 500; }
.problem-score-summary span { font-size: var(--type-caption); }
.problem-cooldown { white-space: nowrap; }
.problem-cooldown.is-waiting { color: var(--accent); font-weight: 700; }
.problem-cooldown > strong { line-height: 0; }
.problem-cooldown small { font-size: inherit; }
.problem-cooldown.is-answer-closed { font-weight: 600; }

.content-grid {
  display: grid; grid-template: auto auto auto 1fr / minmax(0, 1fr) var(--answer-width, var(--span-4));
  column-gap: var(--grid-gutter); align-items: start;
}
.reading-section { padding-bottom: 48px; }
.reading-copy { max-width: var(--span-6); font: 400 var(--type-body)/var(--leading-reading) var(--sans-read); }
.content-grid > .content-section { padding: 24px 0 48px; }
.content-section > h2 { margin: 0; font-size: var(--type-caption); font-weight: 600; letter-spacing: 0.1em; }
.answer-section {
  grid-area: 1 / 2 / span 4; position: sticky; top: 24px; max-height: calc(100vh - 48px); margin-inline: -8px;
  padding: 0 8px 48px; overflow-y: auto;
}
@media (min-width: 1001px) { .reading-copy { max-width: none; } }
@media (max-width: 1000px) {
  .content-grid { display: block; }
  .answer-section { position: static; max-height: none; margin-inline: 0; padding-inline: 0; overflow: visible; }
}
@media (max-width: 760px) {
  .detail-layout { display: block; padding-top: 0; }
  .problem-hero { padding: 32px 0 24px; }
  .problem-hero h1 { font-size: var(--type-lead); line-height: var(--leading-lead); overflow-wrap: anywhere; }
  .problem-meta { line-height: var(--leading-body); }
}

.problem-rail-label {
  display: block; height: 40px; font-size: var(--type-caption); font-weight: 700; line-height: var(--leading-title);
  letter-spacing: 0.08em;
}
.problem-rail-label::before { content: ""; font-size: var(--type-title); }  /* 題と同じ大きさの空の字で、下端を題に合わせる */
.problem-rail-group + .problem-rail-group { margin-top: 24px; }
.problem-rail-group > h2 { display: grid; align-content: center; min-height: 32px; margin: 0; }
.problem-rail-group:first-of-type { padding-top: 8px; }
.problem-rail-group:first-of-type > h2 { margin-bottom: 32px; }
.rail-stage-label {
  justify-self: start; padding: 0 8px; background: color-mix(in srgb, var(--accent) 12%, var(--paper));
  font-size: var(--type-caption); font-weight: 700; line-height: var(--leading-caption); letter-spacing: 0.02em;
}
.problem-rail-group > a {
  position: relative; display: grid; grid-template: "code score" 24px "title title" 24px / minmax(0, 1fr) auto;
  column-gap: 8px; align-content: center; align-items: center; min-height: 64px; padding: 8px 0 7px;
  border-bottom: var(--table-rule);
}
.problem-rail-group > a.has-status { grid-template-areas: "code score" "title status"; }
.problem-rail-group > a > b { font-weight: 500; letter-spacing: -0.025em; }
.rail-score {
  display: grid; grid-template-columns: auto auto; align-items: baseline; gap: 3px; font-family: var(--mono);
  font-variant-numeric: tabular-nums; white-space: nowrap;
}
.rail-score strong { font-weight: 500; }
.rail-score small { color: var(--ink); }
.rail-title {
  grid-area: title; overflow: hidden; font-size: var(--type-caption); font-weight: 600; text-overflow: ellipsis;
  white-space: nowrap;
}
:is(.rail-cooldown, .rail-pending) { grid-area: status; }
:is(.rail-score, .rail-cooldown, .rail-pending) { justify-self: end; }
:is(.rail-cooldown, .preview-cooldown) > b { letter-spacing: -0.025em; }
.problem-rail-group > .is-active :is(b, .rail-title) { font-weight: 700; }
.is-active > .rail-title { text-decoration: underline 2px; }

.problem-preview {
  position: absolute; top: 0; left: calc(100% + var(--grid-gutter)); display: grid; grid-template-columns: 1fr auto;
  column-gap: 16px; width: var(--span-3); padding: 8px 16px 16px; background: var(--preview-background);
  color: var(--preview-foreground); font-family: var(--sans-read); font-size: var(--type-caption); visibility: hidden;
  pointer-events: none;
}
.problem-preview > :is(strong, small, .preview-cooldown, .preview-closed) { grid-column: 1 / -1; }
.problem-preview > strong { font: 600 var(--type-body)/var(--leading-body) var(--sans-id); }
:is(.preview-status, .preview-score) { margin-top: 8px; }
.preview-status { font-weight: 600; }
.preview-score { font-family: var(--mono); text-align: right; }
:is(.preview-cooldown, .preview-closed) { font-weight: 700; }
.problem-rail-group > a:is(:hover, :focus-visible) { z-index: 20; }
.problem-rail-group > a:is(:hover, :focus-visible) .problem-preview { visibility: visible; }

@media (max-width: 760px) {
  .problem-rail {
    display: flex; overflow-x: auto; margin-inline: calc(-1 * var(--page-gutter)); padding-inline: var(--page-gutter);
    scroll-padding-inline: var(--page-gutter);
  }
  .problem-rail-label {
    flex: 0 0 72px; display: flex; align-items: center; height: 56px; line-height: var(--leading-body);
    white-space: nowrap;
  }
  .problem-rail-label::before { content: none; }
  .problem-rail-group { flex: none; display: flex; }
  .problem-rail-group:first-of-type { padding-top: 0; }
  .problem-rail-group + .problem-rail-group { margin: 0 0 0 12px; }
  .problem-rail-group:nth-of-type(n) > h2 { flex: 0 0 94px; margin: 0 8px 0 0; padding: 4px 8px; }
  .rail-stage-label { line-height: var(--leading-body); }
  .problem-rail-group > a { flex: 0 0 176px; min-height: 56px; padding: 4px 8px 3px; }
  .problem-preview { display: none; }
}

.answer-heading-row { display: flex; align-items: center; justify-content: space-between; margin-bottom: 16px; }
.answer-heading-row h2 {
  position: relative; top: 1.5px; margin: 0; font-size: var(--type-lead); font-weight: 600;
  line-height: var(--leading-lead); letter-spacing: 0.1em;
}
.content-grid:has(.reading-section .markdown > h2:first-child) .answer-heading-row h2 { top: 0; }
.answer-heading-tools { display: flex; align-items: center; gap: 12px; }
.answer-preview-switch {
  position: relative; display: inline-flex; padding: 3px; border: 1px solid var(--ink); background: transparent;
}  /* 68×32 */
.answer-preview-switch::before {
  content: ""; position: absolute; top: 3px; left: 3px; width: 30px; height: 24px; background: var(--ink);
  transition: transform 0.15s;
}
.answer-preview-switch[aria-checked="true"]::before { transform: translateX(30px); }
.answer-preview-option {
  position: relative; display: grid; place-items: center; width: 30px; height: 24px; transition: color 0.15s;
}
.answer-preview-option.is-active { color: var(--paper); }
.answer-edit-area, .answer-editor { position: relative; }
.answer-editor textarea { display: block; font-family: "IBM Plex Mono", "Noto Sans JP", monospace; resize: none; }
.answer-edit-area {
  --answer-above: 0px;
  --answer-height: max(240px, round(down, min(100vh - 440px - var(--answer-above), 70vh), 8px));
}
.answer-edit-area.is-below-drafts { --answer-above: 232px; }  /* 上に下書きの選択があるとき */
@media (max-width: 1000px) { .answer-edit-area { --answer-height: 240px; } }
@media (max-width: 760px) { .answer-edit-area { --answer-height: 280px; } }
:is(.answer-editor textarea, .answer-preview) { height: var(--answer-height); }
.answer-preview {
  min-height: 240px; max-height: 70vh; padding: 23px 24px; overflow: auto; border: 1px solid var(--ink);
}
.tab-hint {
  position: absolute; z-index: 5; right: 8px; bottom: 8px; margin: 0; padding: 8px 12px; background: var(--ink);
  color: var(--paper); font-size: var(--type-caption); line-height: var(--leading-caption); pointer-events: none;
}
.answer-resizer {
  position: absolute; z-index: 3; left: 0; bottom: 0; width: 22px; height: 22px; cursor: nesw-resize;
  touch-action: none;
}
.answer-resizer::after {
  content: ""; position: absolute; left: 3px; bottom: 3px; width: 12px; height: 12px; border: solid var(--ink);
  border-width: 0 0 2px 2px; transition: width 0.12s, height 0.12s, border-width 0.12s;
}  /* 左下の L 字。外寸 14 */
.answer-resizer:is(:hover, :focus-visible, .is-dragging)::after {
  width: 18px; height: 18px; border-color: var(--accent); border-width: 0 0 3px 3px;
}
.answer-length {
  margin: 8px 0 0; font-size: var(--type-caption); line-height: var(--leading-caption); text-align: right;
  font-variant-numeric: tabular-nums;
}
.answer-length.is-over { color: var(--accent); font-weight: 700; }
.answer-cooldown {
  margin: 8px 0 0; color: var(--accent); font-size: var(--type-caption); font-weight: 700;
  line-height: var(--leading-caption);
}
.answer-cooldown .numeric { font-weight: 600; }
.answer-actions { margin-top: 16px; }
.button-submit {
  min-height: 56px; padding: 0 24px; font-size: var(--type-caption); font-weight: 600; letter-spacing: 0.08em;
}
.draft-save-status { position: relative; display: inline-flex; }
.draft-save-icon {
  display: grid; place-items: center; width: 32px; height: 32px; padding: 4px; border: 0; background: transparent;
  cursor: help;
}
.draft-save-icon svg { width: 22px; height: 22px; fill: none; stroke: currentColor; stroke-width: 1.7; }
.draft-save-tooltip {
  position: absolute; z-index: 30; top: calc(100% + 6px); right: 0; padding: 8px 12px; background: var(--ink);
  color: var(--paper); font-size: var(--type-caption); line-height: var(--leading-caption); white-space: nowrap;
  visibility: hidden; pointer-events: none;
}
.draft-save-status:is(:hover, :focus-within) .draft-save-tooltip { visibility: visible; }
@media (max-width: 760px) { .answer-heading-row { align-items: flex-start; } }

.draft-conflict {
  display: grid; gap: 8px; margin-bottom: 16px; padding: 15px 16px; border: 1px solid var(--accent);
  font-size: var(--type-caption); line-height: var(--leading-body);
}
.draft-conflict p { margin: 0; }
.draft-conflict strong { color: var(--accent); }
.draft-conflict button { width: 100%; min-height: 32px; font-size: var(--type-caption); font-weight: 600; }
.draft-conflict summary { min-height: 32px; padding-top: 4px; cursor: pointer; }
.draft-conflict summary:is(:hover, :focus-visible) { text-decoration: underline; }
.draft-conflict time { line-height: 0; }
.draft-conflict pre {
  max-height: 240px; margin: 0 0 8px; overflow: auto; font: 400 var(--type-caption)/var(--leading-body) var(--mono);
  white-space: pre-wrap; overflow-wrap: anywhere;
}
.answer-no-attachments { margin: 16px 0 0; font-size: var(--type-caption); line-height: var(--leading-caption); }
.answer-attachments { position: relative; margin-top: 16px; }
.answer-attach-button {
  display: flex; align-items: center; justify-content: space-between; gap: 16px; width: 100%; min-height: 48px;
  padding: 11px 16px; border: 1px solid var(--ink); background: var(--paper); font-size: var(--type-caption);
  font-weight: 600; line-height: var(--leading-caption); text-align: left;
}
.answer-attach-button:is(:hover, :focus-visible):not(:disabled) > span { text-decoration: underline; }
.answer-attachments.is-drop-ready::after {
  content: ""; position: absolute; inset: -4px -8px; border: 1px dashed var(--ink); pointer-events: none;
}
.answer-attachments.is-drop-over::after { border: 2px solid var(--ink); }
.is-drop-ready .answer-attach-button { font-weight: 700; }
.answer-drop-errors {
  margin: 8px 0 0; padding: 0; list-style: none; color: var(--accent); font-size: var(--type-caption);
}
.answer-attachment-list { margin: 8px 0 0; padding: 0; list-style: none; font-size: var(--type-caption); }
.answer-attachment-list li { display: flex; align-items: flex-start; gap: 8px; }
.answer-attachment-list details { flex: 1; min-width: 0; }
.answer-attachment-list summary { display: flex; align-items: center; gap: 8px; min-height: 32px; cursor: pointer; }
.answer-attachment-list span { font-family: var(--mono); overflow-wrap: anywhere; }
.answer-attachment-content {
  max-height: 240px; margin: 4px 0 8px; padding: 4px 0 4px 12px; overflow: auto;
  border-left: 2px solid var(--line-light); font: 400 var(--type-caption)/var(--leading-caption) var(--mono);
  white-space: pre-wrap; overflow-wrap: anywhere;
}
.answer-attachment-remove { margin-right: 9px; }
.log-composer { display: grid; gap: 8px; margin-top: 8px; padding: 11px; border: 1px solid var(--line-light); }
.log-composer-name { display: grid; gap: 8px; font-size: var(--type-caption); }
.log-composer-name input {
  padding: 7px 8px; border: 1px solid var(--ink); background: var(--paper); color: var(--ink);
  font-size: var(--type-body);
}
.log-composer-editor { position: relative; }
.log-composer textarea {
  display: block; min-height: 160px; max-height: 50vh; padding: 12px;
  font: 400 var(--type-caption)/var(--leading-caption) "IBM Plex Mono", "Noto Sans JP", monospace; resize: none;
}
.log-composer-error { margin: 0; color: var(--accent); font-size: var(--type-caption); }
.log-composer-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
.log-composer-actions > :is(button, label) {
  flex: none; width: auto; min-height: 0; padding: 7px 12px; font-size: var(--type-caption); cursor: pointer;
}
.log-composer-actions > .button-primary { padding-block: 8px; }
.log-composer-spacer { flex: 1; }

.deployment-limit { display: flex; align-items: baseline; gap: 8px; margin: 16px 0; }
.deployment-limit > span { font-size: var(--type-caption); line-height: var(--leading-caption); }
.detail-reset {
  margin-top: 16px; display: flex; align-items: center; justify-content: space-between; width: var(--span-2); min-height: 48px;
  padding: 0 16px; font-size: var(--type-caption); font-weight: 600; letter-spacing: 0.08em;
}
.button-reset::after { content: "↻"; min-width: 1em; margin-left: 12px; }
.deployment-list { margin: 16px 0 0; padding: 0; list-style: none; }
.deployment-list li {
  display: grid; grid-template-columns: repeat(2, var(--col)) var(--span-2) minmax(0, 1fr);
  column-gap: var(--grid-gutter); align-items: center; min-height: 40px; border-bottom: var(--table-rule);
}
.selected-answer {
  margin: 24px -12px 0; padding: 23px 11px; border: 1px solid var(--ink); scroll-margin-top: 24px;
}
.selected-answer h3 { margin: 0; font-size: var(--type-body); font-weight: 700; line-height: var(--leading-body); }
.selected-answer .numeric { line-height: 0; }
.selected-answer > .reading-copy { margin-top: 16px; }
.answer-history-attachments { margin: 24px 0 8px; font: 700 var(--type-body)/var(--leading-body) var(--sans-id); }
@media (min-width: 761px) {
  #answer-history .data-table { table-layout: fixed; }
  #answer-history th:nth-child(1) { width: calc(var(--span-2) + var(--grid-gutter) / 2); }
  #answer-history th:nth-child(2) { width: calc(var(--span-2) + var(--grid-gutter)); }
}
@media (max-width: 760px) {
  .deployment-list li { grid-template-columns: repeat(2, minmax(0, 1fr)); padding: 8px 0 7px; }
}

.ranking-row {
  display: grid; grid-template-columns: repeat(var(--grid-columns), minmax(0, 1fr)); column-gap: var(--grid-gutter);
  align-items: baseline; align-content: center; min-height: var(--table-row-height); padding-top: 2px;
  border-bottom: var(--table-rule);
}
.ranking-row > :nth-child(1) { grid-column: 1; }
.ranking-row > :nth-child(2) { grid-column: 2 / -3; }
.ranking-row > :nth-child(3) { grid-column: -3 / -1; text-align: right; }
.ranking-heading {
  min-height: var(--table-header-height); padding-top: 0; font-size: var(--type-caption); font-weight: 500;
}
:is(.ranking-position, .ranking-score) { font-family: var(--mono); font-variant-numeric: tabular-nums; }
.ranking-team { display: flex; align-items: baseline; gap: 8px; }
.ranking-own-marker {
  display: inline-flex; align-items: baseline; gap: 4px; margin-left: 4px; font-size: var(--type-caption);
  font-weight: 700; letter-spacing: 0.08em;
}
.ranking-own-marker::before { content: "◆"; }
.ranking-row.is-team {
  min-height: 72px; margin-inline: calc(var(--grid-gutter) / -2); padding: 4px calc(var(--grid-gutter) / 2) 0;
  background: var(--accent-interactive); color: var(--accent-interactive-text);
}
.ranking-row.is-team :is(.ranking-position, .ranking-team > strong, .ranking-score) {
  font-size: var(--type-lead); font-weight: 700;
}
.ranking-row.is-team small { font-weight: 400; }
@media (max-width: 760px) {
  .ranking-heading { display: none; }
  .ranking-row {
    grid-template: "position score" "team team" / minmax(0, 1fr) auto; gap: 8px 12px; padding: 16px 0 15px;
  }
  .ranking-row > .ranking-position { grid-area: position; }
  .ranking-row > .ranking-score { grid-area: score; }
  .ranking-row > .ranking-team { grid-area: team; flex-wrap: wrap; gap: 0 12px; overflow-wrap: anywhere; }
  .ranking-position::before { content: "順位 "; }
  .ranking-score::before { content: "得点 "; }
  :is(.ranking-position, .ranking-score)::before {
    font-family: var(--sans-id); font-size: var(--type-caption); line-height: 0;
  }
  .ranking-team > strong { width: 100%; font-size: var(--type-lead); }
  .ranking-row.is-team { padding: 16px 12px 15px; }
}

@media (min-width: 761px) {
  :is(.activity-table, .schedule-table) .data-table { table-layout: fixed; }
  :is(.activity-table, .schedule-table) th:nth-child(1) { width: calc(var(--span-2) + var(--grid-gutter) / 2); }
  .activity-table th:nth-child(2) { width: calc(var(--span-6) + var(--grid-gutter)); }
  .activity-table th:nth-child(3) { width: calc(var(--span-2) + var(--grid-gutter)); }
}
@media (min-width: 761px) and (max-width: 1000px) {
  .activity-table th:nth-child(2) { width: calc(var(--span-2) + var(--grid-gutter)); }
}
@media (max-width: 760px) {
  .activity-table { overflow-x: visible; }
  .activity-table .data-table, .activity-table tbody { display: block; width: 100%; margin: 0; }
  .activity-table thead {
    position: absolute; width: 1px; height: 1px; overflow: hidden; clip: rect(0 0 0 0); white-space: nowrap;
  }
  .activity-table tbody tr {
    display: grid; grid-template: "date date" "problem problem" "score answer" / minmax(0, 1fr) auto; gap: 8px 12px;
    padding: 16px 0 15px; border-bottom: var(--table-rule);
  }
  .activity-table tbody td {
    display: block; min-width: 0; height: auto; padding: 0; box-shadow: none; overflow-wrap: anywhere;
  }
  .activity-table td:nth-child(1) { grid-area: date; font-size: var(--type-caption); }
  .activity-table td:nth-child(2) { grid-area: problem; font-weight: 600; }
  .activity-table td:nth-child(3) { grid-area: answer; text-align: right; }
  .activity-table td:nth-child(4) { grid-area: score; white-space: nowrap; }
  .activity-table td:nth-child(4)::before { content: "得点 "; font-size: var(--type-caption); line-height: 0; }
}

.notification-settings {
  display: flex; flex-wrap: wrap; align-items: flex-start; gap: 16px var(--grid-gutter); min-height: 80px;
  padding: 15px 0; border-block: 1px solid var(--line-light);
}
.notification-settings > div { flex: 1; }
.notification-settings :is(h2, p) { margin: 0; }
.notification-settings h2 { font-size: var(--type-body); }
.notification-settings p { font-size: var(--type-caption); }
.notification-settings > .form-error { flex-basis: 100%; color: var(--accent); }
.notification-settings > button { min-height: 48px; padding: 0 16px; }
.notice-actions { justify-content: flex-end; }
.notice-entry {
  display: grid; grid-template-columns: repeat(var(--grid-columns), minmax(0, 1fr)); column-gap: var(--grid-gutter);
  align-items: start; padding: 24px 0 23px; border-bottom: var(--table-rule);
}
.notice-entry > time { grid-column: 1 / span 2; font-family: var(--mono); font-size: var(--type-caption); }
.notice-entry > div { grid-column: 3 / span 8; }
.notice-entry > div > h2 { margin: 0 0 8px; font-size: var(--type-body); font-weight: 600; }
.notice-entry > div > h2 > a { text-decoration: underline; }
.notice-entry > div > button { margin-top: 16px; }
:is(.notice-actions, .notice-entry > div) > button {
  padding: 0 12px; font-size: var(--type-caption); font-weight: 600;
}
@media (max-width: 1000px) { .notice-entry > div { grid-column: 3 / -1; } }
@media (max-width: 760px) {
  .notice-entry { grid-template-columns: minmax(0, 1fr); row-gap: 8px; }
  .notice-entry > :is(time, div) { grid-column: 1; }
}

@media (min-width: 761px) {
  .schedule-table th:is(:nth-child(2), :nth-child(3)) { width: calc(var(--span-3) + var(--grid-gutter)); }
}
@media (min-width: 761px) and (max-width: 1000px) {
  .schedule-table th:is(:nth-child(2), :nth-child(3)) { width: calc(var(--span-2) + var(--grid-gutter)); }
}
.schedule-table .is-running td { font-weight: 700; }
.schedule-state { display: inline-block; vertical-align: top; font-size: var(--type-caption); font-weight: 600; }
.schedule-state.is-running { color: var(--accent); }

.workspace > .content-section { padding: 23px 0 24px; border-top: 1px solid var(--ink); }
.team-heading { display: flex; flex-wrap: wrap; align-items: baseline; gap: 4px 16px; margin-bottom: 16px; }
.team-heading > h2 { margin: 0; font-size: var(--type-lead); line-height: var(--leading-lead); }
.team-heading > p { margin: 0; font-size: var(--type-caption); }
.team-members {
  display: grid; grid-template-columns: repeat(auto-fill, var(--span-2)); gap: 24px var(--grid-gutter);
}
.team-member > h3 { margin: 0; font-size: var(--type-body); line-height: 32px; }
.team-member small { font-family: var(--mono); font-weight: 400; line-height: 0; }
.team-member > .markdown { --md-line: var(--leading-body); margin-top: 8px; font-size: var(--type-caption); }
.team-member > .markdown > :last-child { margin-bottom: 0; }
@media (max-width: 760px) { .team-members { grid-template-columns: minmax(0, 1fr); } }

.profile-account {
  max-width: var(--span-6); margin: 48px 0; padding-top: 7px; border-top: 1px solid var(--line-light);
}
.profile-account > h2 { margin: 48px 0 16px; font-size: var(--type-lead); line-height: var(--leading-lead); }
.profile-logout { min-height: 48px; padding: 0 24px; }

.admin-panel { min-width: 0; margin: 0 0 48px; padding-top: 23px; border-top: 1px solid var(--line); }
.admin-panel > :first-child { margin-top: 0; }
.admin-panel > :last-child { margin-bottom: 0; }
.admin-panel-heading {
  display: flex; align-items: baseline; justify-content: space-between; gap: 16px; margin-bottom: 16px;
}
.admin-panel-heading:has(.admin-badge) { align-items: center; }
.admin-panel-heading > h2 { margin: 0; font-size: var(--type-lead); }
.admin-panel-aside {
  flex: none; font-size: var(--type-caption); line-height: var(--leading-caption); font-variant-numeric: tabular-nums;
}
.text-link { text-decoration: underline; }
.admin-danger { padding-top: 22px; border-top: 2px solid var(--accent); }
.admin-danger h2 { color: var(--accent); }
.admin-danger .button-primary { background: var(--accent-surface); }

:is(.admin-panel, .admin-page-actions) :is(.button-primary, .button-secondary) {
  width: fit-content; min-height: 40px; padding: 0 16px;
}
:is(.admin-panel .data-table, .admin-panel-aside) .button-secondary {
  min-height: 32px; padding: 3px 12px; font-size: var(--type-caption);
}
.admin-panel .data-table .button-secondary { vertical-align: top; }
.admin-panel .form-grid { max-width: var(--span-5); margin: 0; }
.admin-panel .form-grid :is(input, select, textarea) { width: 100%; border-color: var(--line-light); }
.admin-panel .form-grid + :is(.table-scroll, .admin-empty) { margin-top: 32px; }
.admin-panel .data-table { margin: 0; }
.admin-panel .table-scroll .data-table { min-width: 580px; }
.admin-panel .data-table tr:last-child td { box-shadow: none; }  /* 最後の行の下は、次の節の線に任せる */
@media (max-width: 650px) {
  .admin-panel { margin-bottom: 40px; padding-top: 15px; }
  .admin-danger { padding-top: 14px; }
}

.admin-facts {
  display: grid; grid-template-columns: minmax(max-content, var(--span-2)) minmax(0, 1fr);
  gap: 8px var(--grid-gutter); margin: 0 0 24px;
}
.admin-facts > div { display: contents; }
.admin-facts dt { font-size: var(--type-caption); font-weight: 600; }
.admin-facts dd { min-width: 0; margin: 0; overflow-wrap: anywhere; }
:where(.workspace) code:where(:not(.markdown *)) { font-family: var(--mono); font-size: 0.875em; }
.admin-code { font-family: var(--mono); font-size: var(--type-caption); overflow-wrap: anywhere; }
input.admin-code { font-size: inherit; }
.admin-meta { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 24px; margin: 0 0 16px; }
.admin-badge {
  display: inline-flex; align-items: center; margin: 0; padding: 3px 8px; border: 1px solid var(--line-light);
  font-size: var(--type-caption); font-weight: 600; line-height: var(--leading-caption); vertical-align: top;
}
.admin-badge.is-active { border-color: var(--accent); color: var(--accent); }
.admin-empty { padding: 24px 0; }
.admin-row-actions { display: flex; flex-wrap: wrap; gap: 8px; }

.admin-summary-grid {
  display: grid; grid-template-columns: repeat(var(--grid-columns), minmax(0, 1fr)); gap: 32px var(--grid-gutter);
  margin-bottom: 48px;
}
.admin-summary-card {
  grid-column: span 2; display: flex; flex-direction: column; gap: 8px; min-width: 0; padding-top: 15px;
  border-top: 1px solid var(--line); font-size: var(--type-caption);
}
.admin-summary-label { font-weight: 600; }
.admin-summary-number { font: 500 var(--type-display)/var(--leading-display) var(--mono); }
.admin-summary-footer { margin-top: auto; color: var(--accent); }

.team-badge { padding: 8px 16px; background: var(--team-color); color: var(--team-text); }

.admin-panel > h2 { margin-bottom: 16px; font-size: var(--type-lead); line-height: var(--leading-lead); }
.admin-filter-grid { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px var(--grid-gutter); }
.admin-filter-grid label { display: grid; gap: 8px; min-width: 0; font-weight: 600; }
.admin-filter-grid select { width: 100%; height: 144px; padding: 11px 12px; }
.admin-panel > .actions { gap: 16px 12px; margin: 16px 0 0; }
.admin-panel > .actions label {
  display: inline-flex; align-items: center; gap: 8px; font-size: var(--type-caption); cursor: pointer;
}
.admin-panel > .actions input { accent-color: var(--accent); }
.grading-board {
  display: grid; grid-template-columns: repeat(3, minmax(300px, 1fr)); gap: var(--grid-gutter); align-items: start;
  overflow-x: auto;
}
.grading-column { min-width: 0; min-height: 336px; padding-top: 15px; border-top: 1px solid var(--line); }
.grading-column-header {
  display: flex; align-items: baseline; justify-content: space-between; gap: 12px; margin-bottom: 16px;
}
.grading-column-header h2 { margin: 0; font-size: var(--type-lead); line-height: var(--leading-lead); }
.grading-card { margin-bottom: 16px; padding: 15px; border: 1px solid var(--line-light); background: var(--paper); }
.grading-card-link { display: grid; gap: 8px; }
.grading-card-link > span, .grading-card-meta { font-size: var(--type-caption); }
.grading-card-submitted { display: flex; flex-wrap: wrap; gap: 0 12px; }
.grading-card-age { color: var(--accent); font-weight: 700; font-variant-numeric: tabular-nums; }
.grading-card-link b, .grading-detail-age b { font-weight: inherit; }
.grading-card-blocked {
  justify-self: start; padding: 3px 8px; border: 1px solid var(--line-light); line-height: var(--leading-caption);
}
.grading-card-meta { display: flex; gap: 12px; margin: 12px 0; }
.grading-card-actions { display: flex; flex-wrap: wrap; align-items: end; gap: 8px; }
.grading-card-actions label { display: grid; font-size: var(--type-caption); }
.grading-card-actions select { max-width: 135px; height: 32px; padding: 3px 8px; }
.grading-card-actions button { padding: 3px 8px; font-size: var(--type-caption); }
@media (max-width: 650px) { .admin-filter-grid { grid-template-columns: 1fr; } }

.grading-detail-age {
  display: inline-block; margin-left: 8px; padding: 3px 8px; border: 1px solid var(--line-light);
  color: var(--accent); font-size: var(--type-caption); font-weight: 700; line-height: var(--leading-caption);
  font-variant-numeric: tabular-nums; vertical-align: top;
}
.grading-detail-meta { display: flex; flex-wrap: wrap; align-items: center; gap: 16px 24px; margin-bottom: 24px; }
.grading-panes {
  display: flex; min-height: min(70vh, 800px); overflow-x: auto; box-shadow: inset 0 0 0 1px var(--line-light);
}
.grading-pane { display: flex; flex-direction: column; min-width: 220px; overflow: hidden; }
.grading-resizer { flex: 0 0 6px; background: var(--line-light); cursor: col-resize; touch-action: none; }
.grading-pane ~ :is(.grading-pane, .grading-resizer) { border-left: 1px solid var(--line-light); }
.grading-pane-header {
  display: flex; align-items: center; justify-content: space-between; gap: 8px; padding: 8px 12px 7px;
  border-bottom: 1px solid var(--line-light);
}
.grading-pane-header h2 { margin: 0; font-size: var(--type-body); line-height: 32px; }
.grading-pane-header button { padding: 3px 4px; font-size: var(--type-caption); }
.grading-pane-content { flex: 1; min-width: 0; padding: 16px; overflow: auto; overflow-wrap: anywhere; }
.grading-pane-content > h3 { margin: 24px 0 16px; font-size: var(--type-lead); line-height: var(--leading-lead); }
.grading-pane-content > .form-grid { margin: 0 0 24px; }
.grading-pane-content > .form-grid textarea { min-height: 112px; }
.grading-pane.is-collapsed { flex: 0 0 46px !important; min-width: 0; }
.grading-pane.is-collapsed .grading-pane-header { flex-direction: column; }
.grading-pane.is-collapsed h2 { writing-mode: vertical-rl; }

.grading-answer-toolbar {
  display: grid; gap: 16px; padding: 15px 16px 16px; border: 1px solid var(--line-light); border-bottom: 0;
}
.grading-answer-toolbar-top {
  display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px 16px;
}
.grading-answer-eyebrow { display: block; font-weight: 700; letter-spacing: 0.06em; }
.grading-answer-toolbar h3 { margin: 0; font-size: var(--type-lead); }
.grading-answer-actions { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; }
.grading-copy-markdown { padding: 3px 12px; font-size: var(--type-caption); }
.grading-answer-lines {
  border: solid var(--line-light); border-width: 0 1px;
  font: 400 var(--type-caption)/var(--leading-body) var(--sans-read);
}
.grading-answer-line { box-shadow: 0 1px var(--line-light); }
.grading-line-source { display: grid; grid-template-columns: 42px minmax(0, 1fr); min-height: 32px; cursor: pointer; }
.grading-line-number {
  padding: 4px; border: 0; border-right: 1px solid var(--line-light); background: transparent; color: var(--accent);
  font-family: var(--mono); text-align: right;
}
.grading-line-text { padding: 4px 8px; white-space: pre-wrap; overflow-wrap: anywhere; }
.grading-markdown-preview { margin-top: 24px; }
.grading-history { padding-left: 24px; }
.grading-history li { margin-bottom: 16px; }

@media (max-width: 760px) {
  .grading-panes { display: grid; min-height: 0; overflow: visible; }
  .grading-pane { max-height: round(down, 65vh, 8px); box-shadow: 0 1px var(--line-light); }
  .grading-resizer { display: none; }
  .grading-pane.is-collapsed .grading-pane-header { flex-direction: row; }
  .grading-pane.is-collapsed h2 { writing-mode: initial; }
}

.grading-view-switch { display: inline-flex; }
.grading-view-switch button {
  min-height: 32px; padding: 3px 12px; border: 1px solid var(--line-light); background: transparent;
  font-size: var(--type-caption);
}
.grading-view-switch button + button { border-left: 0; }
.grading-view-switch button[aria-pressed="true"] {
  border-color: var(--accent); background: var(--accent); color: var(--accent-interactive-text); font-weight: 700;
}
.grading-compare-controls {
  display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px 16px;
  padding-top: 15px; border-top: 1px solid var(--line-light);
}
.grading-previous-picker {
  display: grid; gap: 8px; min-width: min(100%, 220px); font-size: var(--type-caption); font-weight: 700;
}
.grading-previous-picker select { height: 32px; padding: 0 8px; }
.grading-previous-meta {
  display: flex; flex-wrap: wrap; gap: 8px 16px; margin: 0; font-size: var(--type-caption);
  font-variant-numeric: tabular-nums;
}
.grading-diff-filebar {
  display: flex; align-items: center; justify-content: space-between; padding: 7px 16px;
  border: 1px solid var(--line-light); background: var(--paper); font-size: var(--type-caption); font-weight: 700;
}
.grading-diff-stats { display: inline-flex; gap: 12px; font-family: var(--mono); }
.grading-diff-stats b:last-child, .is-removed .grading-current-marker { color: var(--accent); }
:is(.grading-diff-hunk, .grading-diff-omitted) {
  display: block; width: 100%; padding: 8px 12px 7px; border: 0; border-bottom: 1px solid var(--line-light);
  background: color-mix(in srgb, var(--accent) 7%, var(--paper)); font-family: var(--mono); text-align: left;
}
.is-unified-diff .grading-line-source { grid-template-columns: 42px 42px 22px minmax(0, 1fr); }
:is(.grading-old-line-number, .grading-empty-line-number) {
  padding: 4px; border-right: 1px solid var(--line-light); font-family: var(--mono); text-align: right;
  font-variant-numeric: tabular-nums;
}
.grading-current-marker { padding: 4px 0; font-weight: 700; text-align: center; }
.is-removed .grading-line-source { background: color-mix(in srgb, var(--accent) 11%, var(--paper)); cursor: default; }
.grading-line-source:is(.has-draft, .has-history) .grading-line-text { text-decoration: underline dotted; }
.grading-line-source.is-selected {
  background: color-mix(in srgb, var(--accent) 16%, var(--paper)); box-shadow: inset 3px 0 var(--accent);
}
:is(.grading-line-history, .grading-line-editor) {
  margin: 0 8px 8px 48px; padding: 7px 8px; border: 1px solid var(--line-light); overflow-wrap: anywhere;
}
.is-unified-diff :is(.grading-line-history, .grading-line-editor) { margin-left: 128px; }
.grading-line-editor :is(label, textarea) { display: block; width: 100%; margin-bottom: 8px; }
.grading-line-editor textarea { padding: 8px; border-color: var(--line-light); }
.grading-line-editor button { padding: 3px 8px; }
.grading-line-editor .grading-line-draft {
  display: grid; gap: 0; width: 100%; padding: 0; border: 0; background: transparent; text-align: left;
}
.grading-no-diff { margin: 0; padding: 23px 16px; border: 1px solid var(--line-light); background: var(--paper); }
.grading-attachments { margin-top: 24px; }
.grading-attachments > h3 { margin: 0 0 8px; font-size: var(--type-body); }
.grading-blocked {
  margin: 0 0 16px; padding: 12px 16px; border-left: 3px solid var(--accent); font-size: var(--type-caption);
  line-height: var(--leading-caption);
}
.grading-history-comments { margin-top: 12px; border: 1px solid var(--line-light); }
.grading-history-comments > summary { padding: 7px 12px; color: var(--accent); font-weight: 600; cursor: pointer; }
.grading-history-comments > ol { margin: 0; padding: 4px 12px 8px 32px; border-top: 1px solid var(--line-light); }
.grading-history-comments li { margin: 8px 0; padding-bottom: 8px; overflow-wrap: anywhere; }
.grading-history-comments li + li { padding-top: 12px; border-top: 1px solid var(--line-light); }
.grading-history-comment-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.grading-history-comment-head button { padding: 3px 12px; }
.grading-history-comments p { margin: 8px 0 0; white-space: pre-wrap; }
.grading-history-comment-deleted { font-size: var(--type-caption); }
```

### A.2 theme.js

```js theme.js
{
  const saved = localStorage.getItem("ictsc/theme");
  const dark = matchMedia("(prefers-color-scheme: dark)").matches;
  document.documentElement.dataset.theme = saved === "light" || saved === "dark" ? saved : dark ? "dark" : "light";
}
```

### A.3 design.js

```js design.js
// 本文が載っているグリッド。step は列線から次の列線まで
function gridOf(root) {
  const main = root.closest("main"), css = getComputedStyle(main), box = main.getBoundingClientRect();
  const columns = parseInt(css.getPropertyValue("--grid-columns"));
  const gutter = parseFloat(css.getPropertyValue("--grid-gutter"));
  const left = box.left + parseFloat(css.paddingLeft);
  return { columns, gutter, left, step: (box.right - parseFloat(css.paddingRight) - left + gutter) / columns };
}
// 箱の左端から、その箱とページの右端までに入る列数
function roomFor(box, { columns, gutter, left, step }) {
  const page = columns - Math.round((box.left - left) / step), own = Math.floor((box.width + gutter + 0.5) / step);
  return Math.max(1, Math.min(page, own));
}

function fitMarkdown(root) {
  const px = (value) => parseFloat(value) || 0;
  const sum = (list) => list.reduce((a, b) => a + b, 0);

  // 1. 表の列を列線に載せる
  const grid = gridOf(root);
  for (const table of root.querySelectorAll("table")) {
    const box = table.parentElement.getBoundingClientRect(), start = (box.left - grid.left) / grid.step;
    table.querySelector("colgroup")?.remove();
    table.classList.remove("is-on-grid");
    table.style.width = "";
    if (Math.abs(start - Math.round(start)) > 0.02) continue;  // 列線から始まらない表はそのまま
    const room = roomFor(box, grid);
    const spanOf = (width) => Math.min(room, Math.max(1, Math.ceil((width + grid.gutter - 0.5) / grid.step)));
    const widths = (size) => {
      table.style.width = size;
      return [...table.rows[0].cells].map((cell) => {
        const { paddingLeft, paddingRight } = getComputedStyle(cell);
        return cell.getBoundingClientRect().width - px(paddingLeft) - px(paddingRight);
      });
    };
    table.classList.add("is-measured");
    const full = widths("max-content");
    const least = widths("min-content").map((width, i) => spanOf(Math.max(width, Math.min(full[i], 80))));
    table.classList.remove("is-measured");
    const spans = full.map(spanOf);
    while (sum(spans) > room) {
      const [widest] = spans.map((_, i) => i).filter((i) => spans[i] > least[i])
        .sort((a, b) => spans[b] - spans[a] || full[b] - full[a]);
      if (widest === undefined) break;
      spans[widest] -= 1;
    }
    const tracks = spans.map((span, i) => span * grid.step - (i === spans.length - 1 ? grid.gutter : 0));
    const cols = tracks.map((width) => `<col style="width:${width}px">`).join("");
    table.insertAdjacentHTML("afterbegin", `<colgroup>${cols}</colgroup>`);
    table.style.width = `${sum(tracks)}px`;
    table.classList.add("is-on-grid");
  }

  // 2. ブロックの高さを行の整数倍にする
  const line = px(getComputedStyle(root).getPropertyValue("--md-line"));
  const blocks = [...root.children];
  for (const block of blocks) {
    block.style.removeProperty("--baseline-fill");
    const picture = block.matches("p") && block.querySelectorAll("img").length === 1 && !block.textContent.trim();
    block.classList.toggle("is-figure", picture || block.matches(".mermaid-diagram.is-rendered"));
  }
  const heights = blocks.map((block) => block.getBoundingClientRect().height);
  blocks.forEach((block, i) => {
    const rest = heights[i] % line, fill = line - rest;
    if (rest >= 0.5 && fill >= 0.5) block.style.setProperty("--baseline-fill", `${fill.toFixed(2)}px`);
  });

  // 3. 字間が 0.2em を超えて広がる行のない段落だけ、両端を揃える
  const texts = [...root.querySelectorAll("p, li")].filter((block) => !block.closest("table, pre, .mermaid-diagram"));
  for (const block of texts) block.classList.remove("is-justified");
  const even = texts.filter((block) => {
    const { right } = block.getBoundingClientRect(), range = document.createRange(), items = [];
    const japanese = /[\u3000-\u30ff\u3400-\u9fff\uf900-\ufaff\uff00-\uffef]/;  // 広がるのは空白と日本語の字の後ろ
    (function visit(parent) {
      for (const node of parent.childNodes) {
        if (node.nodeType === 3) {
          for (let i = 0; i < node.data.length; i++) {
            range.setStart(node, i);
            range.setEnd(node, i + 1);
            const box = range.getBoundingClientRect(), space = /\s/.test(node.data[i]);
            if (box.width) items.push({ box, space, stretches: space || japanese.test(node.data[i]) });
          }
        } else if (node.nodeType === 1 && !node.matches("p, li, ul, ol, pre, table, blockquote")) {
          const whole = node.matches("br, .katex, img, input, svg, button");
          if (whole) items.push({ box: node.getBoundingClientRect(), br: node.matches("br") });
          else visit(node);
        }
      }
    })(block);
    const lines = [[]];
    for (const item of items) {
      const last = lines.at(-1);
      if (item.br) { last.written = true; lines.push([]); }
      else if (last.length && item.box.left < last.at(-1).box.left) lines.push([item]);
      else last.push(item);
    }
    return lines.slice(0, -1).every((text) => {
      if (text.written) return true;
      while (text.at(-1)?.space) text.pop();
      if (!text.length) return true;
      const lacks = right - text.at(-1).box.right;
      const gaps = text.slice(0, -1).filter((item) => item.stretches).length;
      return lacks < 1 || (gaps > 0 && lacks / gaps <= 0.2 * px(getComputedStyle(block).fontSize));
    });
  });
  for (const block of even) block.classList.add("is-justified");
}

// Mermaid を読み込んだページだけ。fitMarkdown より先に描く。明暗を切り替えたら描き直す
async function drawDiagrams(root) {
  const boxes = [...root.querySelectorAll(".mermaid-diagram")];
  if (!boxes.length || !window.mermaid) return;
  const css = getComputedStyle(root), dark = document.documentElement.dataset.theme === "dark";
  const [paper, ink, weak, accent, font] = ["--paper", "--ink", "--disabled", "--accent", "--sans-id"]
    .map((name) => css.getPropertyValue(name).trim());
  const mark = dark ? ink : accent, markText = dark ? accent : paper;
  const paint = (color, names) => Object.fromEntries(names.split(/\s+/).map((name) => [name, color]));
  // 字幅は描くときに測られるので、先に書体を読み込む
  await Promise.all([document.fonts.load(`400 16px ${font}`, "Aa0"), document.fonts.load(`700 16px ${font}`, "あ漢")]);
  mermaid.initialize({
    startOnLoad: false, securityLevel: "strict", theme: "base", darkMode: dark, fontFamily: font,
    flowchart: { curve: "linear" },
    themeVariables: {
      fontSize: "16px",
      ...paint(paper, `background primaryColor secondaryColor tertiaryColor mainBkg clusterBkg edgeLabelBackground
        noteBkgColor actorBkg labelBoxBkgColor activationBkgColor sequenceNumberColor sectionBkgColor
        altSectionBkgColor taskBkgColor pieStrokeColor pieSectionTextColor`),
      ...paint(ink, `primaryTextColor primaryBorderColor secondaryTextColor secondaryBorderColor tertiaryTextColor
        tertiaryBorderColor lineColor textColor nodeBorder nodeTextColor titleColor noteTextColor actorBorder
        actorTextColor actorLineColor signalColor signalTextColor labelBoxBorderColor labelTextColor loopTextColor
        activationBorderColor taskBorderColor taskTextColor taskTextOutsideColor pie1 pieOuterStrokeColor
        pieTitleTextColor pieLegendTextColor`),
      ...paint(weak, "clusterBorder noteBorderColor doneTaskBkgColor doneTaskBorderColor gridColor pie3"),
      ...paint(accent, "activeTaskBkgColor activeTaskBorderColor critBkgColor critBorderColor todayLineColor pie2"),
    },
    themeCSS: `
      .node :is(rect, polygon, circle, ellipse, path), .cluster rect, .actor, .note, .task, rect.labelBox,
      .flowchart-link, .edgePath .path, .messageLine0, .messageLine1, .relation, .transition { stroke-width: 2px; }
      .nodeLabel, .edgeLabel, .label, .actor, .messageText, .noteText, .taskText, .sectionTitle, .titleText, text {
        font-weight: 700; }
      .edgeLabel, .edgeLabel p, .labelBkg { background-color: ${paper}; }
      .node.accent :is(rect, polygon, circle, ellipse, path) { fill: ${mark} !important; stroke: ${mark} !important; }
      .node.accent :is(.nodeLabel, .nodeLabel *, text) { color: ${markText} !important; fill: ${markText} !important; }
      marker path { stroke: ${ink}; }`,
  });
  for (const [i, box] of boxes.entries()) {
    const output = box.querySelector(".mermaid-output") ?? box.appendChild(document.createElement("div"));
    output.className = "mermaid-output";
    try {
      output.innerHTML = (await mermaid.render(`diagram-${i}`, box.querySelector(".mermaid-source").textContent)).svg;
    } catch {
      output.textContent = "図を描画できませんでした。記法を確認してください。";  // 元の記述は残し、その下に出す
      box.classList.add("is-failed");
      continue;
    }
    const svg = output.querySelector("svg"), { width, height } = svg.viewBox.baseVal;
    const [columns, lines] = box.dataset.figure?.split("x").map(Number) ?? [];
    // 枠を書かない図は、描いた幅が入るいちばん狭い列数
    const room = Math.max(2, roomFor(box.getBoundingClientRect(), gridOf(root)));
    const sizes = [2, 3, 4, 6, 8, 12].filter((size) => size <= room);
    const fits = columns ?? sizes.find((size) => size * 120 - 24 >= width) ?? sizes.at(-1);
    box.style.setProperty("--figure-columns", fits);
    const shrink = Math.min(1, lines ? (lines * 32) / height : 1);
    box.style.setProperty("--drawing-width", `${(width * shrink).toFixed(2)}px`);
    svg.setAttribute("width", width);
    svg.setAttribute("height", height);
    svg.setAttribute("preserveAspectRatio", "xMinYMin meet");
    box.classList.add("grid-figure", "is-rendered");
  }
}

// 続けて呼ばれても、前の回が終わってから次を始める（同じ図を同時に描くと失敗する）
let turn = Promise.resolve();
function fitAll() {
  turn = turn.then(async () => {
    await document.fonts.ready;
    for (const root of document.querySelectorAll("main .markdown")) {
      if (!root.querySelector(".is-rendered")) await drawDiagrams(root);
      fitMarkdown(root);
    }
  });
  return turn;
}
fitAll();
addEventListener("load", fitAll);  // 画像が届いたあとにもう一度
document.fonts.addEventListener("loadingdone", fitAll);  // 書体があとから届いたときも
addEventListener("resize", fitAll);

// 760px 以下: いまの問題を、問題ナビの帯の中央に送る
document.fonts.ready.then(() => {
  const rail = document.querySelector(".problem-rail"), current = rail?.querySelector('[aria-current="page"]');
  if (!current || !matchMedia("(max-width: 760px)").matches) return;
  const a = rail.getBoundingClientRect(), b = current.getBoundingClientRect();
  rail.scrollLeft += b.left - a.left - (a.width - b.width) / 2;
});
```

### A.4 アイコン

```html icons.html
<!-- bell -->
<path d="M6 16v-5a6 6 0 0 1 12 0v5l1.5 2h-15z" />
<path d="M10 21h4" />
<!-- gear -->
<circle cx="12" cy="12" r="6.5" />
<circle cx="12" cy="12" r="2.5" />
<path d="M12 2.5v3M12 18.5v3M2.5 12h3M18.5 12h3M5.3 5.3l2.1 2.1M16.6 16.6l2.1 2.1M5.3 18.7l2.1-2.1M16.6 7.4l2.1-2.1" />
<!-- pencil -->
<path d="M15.5 4.5l4 4L9 19H5v-4z"/><path d="M13 7l4 4"/>
<!-- eye -->
<path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/>
<!-- file-plus -->
<path d="M14 3H6.5A1.5 1.5 0 0 0 5 4.5v15A1.5 1.5 0 0 0 6.5 21h11a1.5 1.5 0 0 0 1.5-1.5V8z"/>
<path d="M14 3v5h5M12 11v6M9 14h6"/>
<!-- close -->
<path d="M6 6l12 12M18 6L6 18"/>
<!-- download -->
<path d="M12 4v11M7.5 10.5 12 15l4.5-4.5"/><path d="M5 19h14"/>
<!-- copy -->
<rect x="8.5" y="8.5" width="11" height="11" rx="1.5"/>
<path d="M15.5 8.5V5.5A1.5 1.5 0 0 0 14 4H5.5A1.5 1.5 0 0 0 4 5.5V14a1.5 1.5 0 0 0 1.5 1.5h3"/>
<!-- check -->
<path d="M5 12.5l4.5 4.5L19 7.5"/>
<!-- saved -->
<path d="M4 5.5A1.5 1.5 0 0 1 5.5 4h11l3.5 3.5v11a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 18.5z"/>
<path d="M8 4v4.5h7V4"/><path d="M9 14.5l2 2 4-4"/>
```

## 付録B. 検算の表

読まなくてよい。`check.mjs` が読む。実物を高さ 900px の画面で測った値で、許容は ±2px。暗い表示でも同じ。

- 文字は字の箱の左上 `x, y`。□ は箱で、左上の `x, y` と `幅×高さ`。「–」はその幅では出ないもの。
- `x` が負や画面の幅より大きいものは、横に送る帯や表の中で、画面の外にある。
- 時刻で変わる文言（残り時間、再提出までの分数、提出からの分数）は載せていない。

問題一覧。ヘッダーとフッターを含む。

| contestant-problems | 1440 | 900 | 375 |
|---|---|---|---|
| 順位 | 265.3, 15 | 247, 15 | – |
| 1位 | 305.3, 3 | 287, 3 | – |
| 2,130 | 305.3, 24 | 287, 24 | – |
| 12位 | 402.4, 1.5 | 383.1, 1.5 | – |
| 1,230 | 402.4, 17.5 | 383.1, 17.5 | – |
| / 2,450 | 466.4, 25.5 | 447.1, 25.5 | – |
| 問題一覧（メニュー） | 742.7, 12 | – | – |
| 本日の 残り時間 | 1242.4, 7 | 594.9, 7 | 203, -1 |
| 2日目の問題 | 32, 92 | 32, 92 | 16, 76 |
| 問題ID / 状態 | 32, 182.5 | – | – |
| 状態 | – | 32, 182.5 | 16, 158.5 |
| 得点 | 148.7, 182.5 | 139.5, 182.5 | 135.7, 158.5 |
| カテゴリ | 265.3, 182.5 | 354.5, 182.5 | 255.3, 158.5 |
| 問題（見出し行） | 498.7, 182.5 | 569.5, 182.5 | – |
| □ 1件目の行 | 32, 216　1376×56 | 32, 216　836×56 | 16, 192　343×112 |
| A04 | 32, 230 | 32, 230 | 16, 206 |
| —（A04 の得点） | 148.7, 231 | 139.5, 231 | 303, 207 |
| / 200（A04） | 168.7, 239 | 159.5, 239 | 323, 215 |
| 無線（A04） | 265.3, 234 | 354.5, 234 | 16, 275 |
| 無線LANに接続できない | 498.7, 230 | 569.5, 230 | 16, 241 |
| 両日の問題 | 32, 444 | 32, 444 | 16, 588 |
| A02 | 32, 582 | 32, 582 | 16, 718 |
| 80 | 148.7, 583 | 139.5, 583 | 291, 719 |
| 再提出まで 分 | 148.7, 605 | 139.5, 605 | 192.6, 726 |
| Webサーバーに接続できない | 498.7, 582 | 569.5, 582 | 16, 753 |
| 1日目の問題 | 32, 852 | 32, 852 | 16, 1212 |
| A01 | 32, 990 | 32, 990 | 16, 1342 |
| DNSの名前解決ができない | 587.6, 990 | 658.5, 990 | 105, 1377 |
| 競技システム REGALIA | 32, 1320 | 32, 1320 | 16, 1896 |
| ICTSC 2026 | 1324, 1320 | 784, 1320 | 275, 1896 |
| ページの高さ | 1360 | 1360 | 1936 |

1つ目の絞り込みを開いた状態。

| contestant-problems-filter-open-filled | 1440 | 900 | 375 |
|---|---|---|---|
| □ メニュー | 32, 216　220×240 | 32, 216　220×240 | 16, 192　220×240 |
| 状態で絞り込む | 50, 232 | 50, 232 | 34, 208 |
| 未回答 | 86, 268 | 86, 268 | 70, 244 |
| 採点中 | 86, 304 | 86, 304 | 70, 280 |
| 0点 | 86, 412 | 86, 412 | 70, 388 |
| ページの高さ | 1360 | 1360 | 1936 |

受付中、添付なし。

| contestant-problem-B02 | 1440 | 900 | 375 |
|---|---|---|---|
| 問題一覧（問題ナビ） | 32, 113 | 32, 113 | -251, 67 |
| 2日目 | 40, 151 | 40, 151 | -163, 67 |
| A04 | 32, 216 | 32, 216 | -69, 52 |
| 無線LANに接続できない | 32, 243 | 32, 243 | -69, 79 |
| コンテナが起動を繰り返す | 32, 307 | 32, 307 | 107, 79 |
| 両日 | 40, 431 | 40, 431 | 479, 67 |
| A02 | 32, 464 | 32, 464 | 573, 52 |
| 再提出まで 分 | 151.5, 491 | 133.2, 491 | 643.2, 79 |
| 1日目 | 40, 743 | 40, 743 | 1297, 67 |
| 受付時間外（A01） | 181.3, 803 | 163, 803 | 1491, 79 |
| B02:コンテナが起動を繰り返す. | 265.3, 92 | 247, 92 | 16, 137 |
| サーバー | 265.3, 148 | 247, 148 | 16, 176 |
| 300点 | 362.3, 149 | 344, 149 | 113, 177 |
| / 300点満点 | 415.1, 153 | 396.8, 153 | 165.8, 181 |
| 回答受付中 | 520.1, 148 | 501.8, 148 | 270.8, 176 |
| 状況 | 265.3, 209 | 247, 209 | 16, 225 |
| 監視対象の… | 265.3, 244 | 247, 244 | 16, 260 |
| api-gateway | 411.9, 249 | 391.4, 249 | 166.6, 265 |
| 調査内容 | 265.3, 369 | 247, 369 | 16, 449 |
| 確認事項 | 265.3, 561 | 247, 561 | 16, 737 |
| 回答 | 965.3, 209 | 247, 737 | 16, 977 |
| □ プレビューの切り替え | 1340, 208　68×32 | 800, 736　68×32 | 291, 976　68×32 |
| □ 入力欄 | 965.3, 256　442.7×456 | 247, 784　621×240 | 16, 1024　343×280 |
| 0 / 3,000 文字 | 1327, 719 | 789, 1031 | 280, 1311 |
| この問題ではログを添付できません。… | 965.3, 751 | 247, 1063 | 16, 1343 |
| □ 提出ボタン | 965.3, 784　442.7×56 | 247, 1096　621×56 | 16, 1392　343×56 |
| 回答を提出 | 1154.3, 803 | 525.1, 1115 | 155.1, 1411 |
| 再展開 | 265.3, 763 | 247, 1227 | 16, 1523 |
| 減点なしの上限: | 265.3, 804 | 247, 1268 | 16, 1564 |
| □ 環境をリセット | 265.3, 840　209.3×48 | 247, 1304　191×48 | 16, 1600　163.5×48 |
| 環境をリセット | 282.3, 855 | 264, 1319 | 33, 1615 |
| 再展開履歴はありません。 | 265.3, 904 | 247, 1368 | 16, 1664 |
| 提出履歴（見出し） | 265.3, 1019 | 247, 1483 | 16, 1779 |
| 提出はありません。 | 265.3, 1056 | 247, 1520 | 16, 1816 |
| 競技システム REGALIA | 32, 1264 | 32, 1728 | 16, 2024 |
| ページの高さ | 1304 | 1768 | 2064 |

待ちのあいだ、提出履歴2件。上と違う所だけ。

| contestant-problem-B02-filled | 1440 | 900 | 375 |
|---|---|---|---|
| 300点 | 362.3, 149 | 344, 149 | 113, 177 |
| 再提出まで | 520.1, 148 | 501.8, 148 | 49, 200 |
| 0 / 3,000 文字 | 1327, 719 | 789, 1031 | 280, 1335 |
| □ 提出ボタン | 965.3, 808　442.7×56 | 247, 1120　621×56 | 16, 1440　343×56 |
| 提出履歴（見出し） | 265.3, 1019 | 247, 1507 | 16, 1827 |
| 回答（表の見出し） | 265.3, 1075 | 247, 1563 | 16, 1883 |
| 提出日時 | 498.7, 1075 | 462, 1563 | 109.2, 1883 |
| 得点 | 732, 1075 | 677, 1563 | 307.3, 1883 |
| #2 | 265.3, 1113 | 247, 1601 | 16, 1921 |
| 2026/9/2 11:50:00 | 498.7, 1114 | 462, 1602 | 109.2, 1922 |
| 採点中 | 732, 1112 | 677, 1600 | 307.3, 1920 |
| #1 | 265.3, 1153 | 247, 1641 | 16, 1961 |
| 120 | 732, 1153 | 677, 1641 | 307.3, 1961 |
| 競技システム REGALIA | 32, 1376 | 32, 1864 | 16, 2184 |
| ページの高さ | 1416 | 1904 | 2224 |

添付あり。問題文に表とコード。

| contestant-problem-A02-attach | 1440 | 900 | 375 |
|---|---|---|---|
| A02:Webサーバーに接続できない. | 265.3, 92 | 247, 92 | 16, 137 |
| 80点 | 362.3, 149 | 344, 149 | 113, 177 |
| 状況 | 265.3, 209 | 247, 209 | 16, 225 |
| 指定された… | 265.3, 244 | 247, 244 | 16, 260 |
| 環境 | 265.3, 305 | 247, 337 | 16, 353 |
| ホスト | 265.3, 343 | 247, 375 | 16, 391 |
| アドレス | 382, 343 | 354.5, 375 | 105.8, 391 |
| router-a | 265.3, 372 | 247, 404 | 16, 420 |
| 10.20.1.1 | 382, 372 | 354.5, 404 | 105.8, 420 |
| □ コードの枠 | 265.3, 432　676×56 | 247, 464　621×56 | 16, 480　343×56 |
| ip | 282.3, 451 | 264, 483 | 33, 499 |
| route | 299.1, 451 | 280.8, 483 | 49.8, 499 |
| □ 入力欄 | 965.3, 256　442.7×456 | 247, 624　621×240 | 16, 640　343×280 |
| 0 / 3,000 文字 | 1327, 719 | 789, 871 | 280, 927 |
| □ 添付のボタン | 965.3, 752　442.7×48 | 247, 904　621×48 | 16, 960　343×56 |
| ログの添付… | 982.3, 767 | 264, 919 | 33, 971 |
| □ 提出ボタン | 965.3, 816　442.7×56 | 247, 968　621×56 | 16, 1032　343×56 |
| 再展開 | 265.3, 571 | 247, 1099 | 16, 1163 |
| 提出履歴（見出し） | 265.3, 827 | 247, 1355 | 16, 1419 |
| 競技システム REGALIA | 32, 1144 | 32, 1600 | 16, 1664 |
| ページの高さ | 1184 | 1640 | 1704 |

受付終了。

| contestant-problem-A01-closed | 1440 | 900 | 375 |
|---|---|---|---|
| A01:DNSの名前解決ができない. | 265.3, 92 | 247, 92 | 16, 137 |
| ネットワーク | 265.3, 148 | 247, 148 | 16, 176 |
| 回答終了 | 552.1, 148 | 533.8, 148 | 49, 200 |
| □ 提出ボタン | 965.3, 784　442.7×56 | 247, 936　621×56 | 16, 1032　343×56 |
| 再展開 | 265.3, 571 | 247, 1067 | 16, 1163 |
| 競技システム REGALIA | 32, 1144 | 32, 1568 | 16, 1664 |
| ページの高さ | 1184 | 1608 | 1704 |

8章の要素を全部入れた問題文。図は 6x12 の画像、4x8 の画像、6x9 の Mermaid、枠なしの Mermaid の順。

| contestant-problem-B04-all-elements-filled | 1440 | 900 | 375 |
|---|---|---|---|
| 概要 | 265.3, 209 | 247, 209 | 16, 249 |
| 運用手順書 | 790.4, 276 | 247, 276 | 211.3, 380 |
| これまでの経緯 | 265.3, 370 | 247, 370 | 16, 474 |
| 構成 | 265.3, 785 | 247, 817 | 16, 1209 |
| 対象のホストは…（6x12 の画像の下） | 265.3, 1268 | 247, 1268 | 16, 1500 |
| ホスト | 265.3, 1335 | 247, 1335 | 16, 1599 |
| 役割 | 382, 1335 | 354.5, 1335 | 105.8, 1599 |
| アドレス | 498.6, 1335 | 569.5, 1335 | 285.3, 1599 |
| 備考 | 732, 1335 | 784.5, 1335 | 464.8, 1599 |
| app01 | 265.3, 1396 | 247, 1396 | 16, 1660 |
| db01 | 265.3, 1524 | 247, 1524 | 16, 1788 |
| 発生状況 | 265.3, 1585 | 247, 1585 | 16, 1849 |
| 確認できていること（4x8 の画像の下） | 265.3, 1938 | 247, 1938 | 16, 2170 |
| 502 は web01 の nginx が返している | 289.3, 1972 | 271, 1972 | 32, 2204 |
| app01 のプロセスは動き続けている | 313.3, 2004 | 295, 2004 | 48, 2236 |
| 調査の手順 | 265.3, 2130 | 247, 2130 | 16, 2362 |
| 再現の確認 | 286.3, 2292 | 268, 2292 | 37, 2524 |
| 処理の流れ | 265.3, 2386 | 247, 2386 | 16, 2618 |
| 夜間バッチの設定（6x9 の図の下） | 265.3, 2676 | 247, 2644 | 16, 2812 |
| □ 1つ目のコード | 265.3, 2704　676×80 | 247, 2672　621×80 | 16, 2840　343×80 |
| □ 2つ目のコード | 265.3, 2832　676×128 | 247, 2800　621×128 | 16, 2968　343×128 |
| □ 引用 | 265.3, 2992　676×64 | 247, 2960　621×64 | 16, 3128　343×96 |
| 判断の目安（区切り線の下） | 265.3, 3153 | 247, 3121 | 16, 3321 |
| 原因の切り分け | 265.3, 3378 | 247, 3345.9 | 16, 3578 |
| 提出物（枠なしの図の下） | 265.3, 4017 | 247, 3984.9 | 16, 4088.9 |
| 脚注 | 265.3, 4151 | 247, 4118.9 | 16, 4254.9 |
| 手順書は架空のものです。 | 289.3, 4203 | 271, 4170.9 | 32, 4306.9 |
| 再展開 | 265.3, 4323 | 247, 4754.9 | 16, 4946.9 |
| 競技システム REGALIA | 32, 4824 | 32, 5255.9 | 16, 5447.9 |
| ページの高さ | 4864 | 5296 | 5488 |

B02 のページで、問題ナビの B04 にホバーした状態。

| contestant-problem-rail-hover-filled | 1440 | 900 | 375 |
|---|---|---|---|
| ネットワーク（吹き出し） | 281.3, 371 | 263, 371 | – |
| 採点済み（吹き出し） | 281.3, 403 | 263, 403 | – |
| 70点 / 200点満点 | 469.7, 404 | 423.9, 404 | – |
| ページの高さ | 1416 | 1872 | 2176 |

| contestant-ranking | 1440 | 900 | 375 |
|---|---|---|---|
| 順位表（題） | 32, 92 | 32, 92 | 16, 76 |
| 順位（見出し行） | 32, 182.5 | 32, 182.5 | – |
| チーム（見出し行） | 148.7, 182.5 | 139.5, 182.5 | – |
| 得点（見出し行） | 1384, 182.5 | 844, 182.5 | – |
| □ 1位の行 | 32, 216　1376×56 | 32, 216　836×56 | 16, 144　343×112 |
| 1 | 32, 233.5 | 32, 233.5 | 43, 162 |
| NETWORK LAB | 148.7, 232.5 | 139.5, 232.5 | 16, 189 |
| ICTSC（1位） | 275.1, 236.5 | 265.9, 236.5 | 16, 219 |
| 2,130（表） | 1360, 233.5 | 820, 233.5 | 311, 162 |
| □ 自チームの行 | 20, 328　1400×72 | 20, 328　860×72 | 8, 368　359×112 |
| 12 | 32, 351 | 32, 351 | 47, 383 |
| KERNEL PANIC | 148.7, 350 | 139.5, 350 | 20, 413 |
| 自チーム | 369.9, 358 | 360.8, 358 | 88, 443 |
| 1,230（表） | 1348, 351 | 808, 351 | 295, 383 |
| 13 | 32, 417.5 | 32, 417.5 | 43, 498 |
| ROUTE | 148.7, 416.5 | 139.5, 416.5 | 16, 525 |
| 競技システム REGALIA | 32, 860 | 32, 860 | 16, 860 |
| ページの高さ | 900 | 900 | 900 |

| contestant-activity-filled | 1440 | 900 | 375 |
|---|---|---|---|
| 提出履歴（題） | 32, 92 | 32, 92 | 16, 76 |
| チームの回答と採点状況 | 965.3, 119 | 736, 119 | 16, 135 |
| 提出日時 | 32, 203 | 32, 203 | – |
| 問題 | 265.3, 203 | 247, 203 | – |
| 回答 | 965.3, 203 | 462, 203 | – |
| 得点 | 1198.7, 203 | 677, 203 | – |
| 2026/9/2 11:52:00 | 32, 242 | 32, 254 | 16, 196 |
| A02 | 265.3, 240 | 247, 240 | 16, 224 |
| Webサーバーに接続できない | 296.2, 240 | 247, 240 | 47.4, 224 |
| 80 | 1198.7, 241 | 677, 253 | 43, 257 |
| 150 | 1232.2, 241 | 710.6, 253 | 76.6, 257 |
| 回答 を見る | 965.3, 240 | 462, 252 | 251.9, 256 |
| #1 | 1001.3, 241 | 498, 253 | 287.8, 257 |
| 2026/9/2 11:50:00 | 32, 282 | 32, 318 | 16, 316 |
| 採点中 | 1198.7, 280 | 677, 316 | 43, 376 |
| 競技システム REGALIA | 32, 860 | 32, 860 | 16, 860 |
| ページの高さ | 900 | 900 | 900 |

通知の設定にエラーの1行が出て、ボタンが使えない状態。

| contestant-announces | 1440 | 900 | 375 |
|---|---|---|---|
| お知らせ | 32, 92 | 32, 92 | 16, 76 |
| Web Push通知 | 32, 184 | 32, 184 | 16, 160 |
| 新しいお知らせをブラウザの通知で受け取れます。 | 32, 211 | 32, 211 | 16, 187 |
| □ 通知を有効にする | 1246, 184　162×48 | 706, 184　162×48 | 197, 160　162×48 |
| Error: /api/v1/contestant/web-push/config | 32, 251 | 32, 251 | 16, 251 |
| □ 通知の設定 | 32, 168　1376×120 | 32, 168　836×120 | 16, 144　343×144 |
| □ すべて既読にする | 1286, 312　122×32 | 746, 312　122×32 | 237, 312　122×32 |
| □ お知らせ1件 | 32, 368　1376×160 | 32, 368　836×160 | 16, 368　343×224 |
| 2026/9/1 12:00:00 | 32, 396 | 32, 396 | 16, 396 |
| 競技を開始しました | 265.3, 392 | 247, 392 | 16, 424 |
| 問題一覧から問題を確認し、回答を提出してください。 | 265.3, 428 | 247, 428 | 16, 460 |
| □ 既読にする | 265.3, 472　86×32 | 247, 472　86×32 | 16, 536　86×32 |
| 競技システム REGALIA | 32, 860 | 32, 860 | 16, 860 |
| ページの高さ | 900 | 900 | 900 |

| contestant-announce | 1440 | 900 | 375 |
|---|---|---|---|
| お知らせ一覧へ戻る | 32, 67 | 32, 67 | 16, 67 |
| 競技を開始しました | 32, 92 | 32, 92 | 16, 76 |
| 問題一覧から問題を確認し、回答を提出してください。 | 32, 172 | 32, 172 | 16, 148 |
| 競技システム REGALIA | 32, 860 | 32, 860 | 16, 860 |
| ページの高さ | 900 | 900 | 900 |

| contestant-schedule | 1440 | 900 | 375 |
|---|---|---|---|
| スケジュール（切り替え） | 32, 60 | 32, 60 | 16, 60 |
| ルール（切り替え） | 152, 60 | 152, 60 | 136, 60 |
| チーム（切り替え） | 224, 60 | 224, 60 | 208, 60 |
| スケジュール | 32, 140 | 32, 140 | 16, 124 |
| 競技時間（日本時間） | 965.3, 167 | 748, 167 | 16, 183 |
| 枠 | 32, 251 | 32, 251 | 16, 259 |
| 開始 | 265.3, 251 | 247, 251 | 70.5, 259 |
| 終了（見出し行） | 615.3, 251 | 462, 251 | 198.7, 259 |
| 状態 | 965.3, 251 | 677, 251 | 326.9, 259 |
| day1 | 32, 288 | 32, 288 | 16, 308 |
| 9/1(火) 00:00 | 265.3, 290 | 247, 290 | 70.5, 298 |
| 終了（day1 の状態） | 965.3, 291 | 677, 291 | 326.9, 311 |
| both | 32, 328 | 32, 328 | 16, 372 |
| 9/2(水) 14:13 | 615.3, 330 | 462, 330 | 198.7, 362 |
| 開催中（both） | 965.3, 331 | 677, 331 | 326.9, 363 |
| day2 | 32, 368 | 32, 368 | 16, 436 |
| 競技システム REGALIA | 32, 860 | 32, 860 | 16, 860 |
| ページの高さ | 900 | 900 | 900 |

| contestant-teams-filled | 1440 | 900 | 375 |
|---|---|---|---|
| スケジュール（切り替え） | 32, 60 | 32, 60 | 16, 60 |
| ルール（切り替え） | 152, 60 | 152, 60 | 136, 60 |
| チーム（切り替え） | 224, 60 | 224, 60 | 208, 60 |
| チーム（題） | 32, 140 | 32, 140 | 16, 124 |
| □ 1つ目の節 | 32, 216　1376×256 | 32, 216　836×344 | 16, 192　343×552 |
| 開発チーム | 32, 241 | 32, 241 | 16, 217 |
| ICTSC | 148, 249 | 148, 249 | 132, 225 |
| 山田 花子 | 32, 292 | 32, 292 | 16, 268 |
| @dev-hanako | 103.9, 297 | 103.9, 297 | 87.9, 273 |
| ネットワークを担当しています。BGP と OSPF の切り分けが得意です。 | 32, 331 | 32, 331 | 16, 307 |
| 鈴木 健二 | 265.3, 292 | 247, 292 | 16, 380 |
| Sho Tanaka | 498.7, 292 | 462, 292 | 16, 468 |
| 今回は Kubernetes まわりの問題を中心に解く予定です。 | 498.7, 403 | 462, 403 | 16, 555 |
| 高橋 結衣 | 965.3, 292 | 32, 476 | 16, 660 |
| □ 2つ目の節 | 32, 472　1376×128 | 32, 560　836×128 | 16, 744　343×128 |
| KERNEL PANIC | 32, 497 | 32, 585 | 16, 769 |
| 競技システム REGALIA | 32, 860 | 32, 860 | 16, 992 |
| ページの高さ | 900 | 900 | 1032 |

| contestant-rule-filled | 1440 | 900 | 375 |
|---|---|---|---|
| スケジュール（切り替え） | 32, 60 | 32, 60 | 16, 60 |
| ルール（切り替え） | 152, 60 | 152, 60 | 136, 60 |
| チーム（切り替え） | 224, 60 | 224, 60 | 208, 60 |
| ルール（題） | 32, 140 | 32, 140 | 16, 124 |
| 競技の進め方 | 32, 217 | 32, 217 | 16, 193 |
| 問題は公開された… | 32, 252 | 32, 252 | 16, 228 |
| 他のチームの環境へ接続しない | 56, 316 | 56, 348 | 32, 356 |
| 採点 | 32, 410 | 32, 442 | 16, 450 |
| 種類 | 32, 447 | 32, 479 | 16, 487 |
| 配点 | 148.7, 447 | 139.5, 479 | 105.8, 487 |
| 記述式 | 32, 476 | 32, 508 | 16, 516 |
| 100 | 148.7, 476 | 139.5, 508 | 105.8, 516 |
| 実技 | 32, 508 | 32, 540 | 16, 548 |
| 競技システム REGALIA | 32, 860 | 32, 860 | 16, 860 |
| ページの高さ | 900 | 900 | 900 |

| contestant-profile-filled | 1440 | 900 | 375 |
|---|---|---|---|
| プロフィール（題） | 32, 92 | 32, 92 | 16, 76 |
| 競技者名 | 32, 168 | 32, 168 | 16, 144 |
| □ 競技者名の欄 | 32, 200　676×48 | 32, 200　621×48 | 16, 176　343×48 |
| 表示名 | 32, 272 | 32, 272 | 16, 248 |
| 自己紹介 | 32, 376 | 32, 376 | 16, 352 |
| □ 自己紹介の欄 | 32, 408　676×160 | 32, 408　621×160 | 16, 384　343×160 |
| □ 更新する | 32, 592　676×48 | 32, 592　621×48 | 16, 568　343×48 |
| □ アカウントの線 | 32, 688　676×152 | 32, 688　621×152 | 16, 664　343×152 |
| アカウント | 32, 745 | 32, 745 | 16, 721 |
| □ ログアウト | 32, 792　130×48 | 32, 792　130×48 | 16, 768　130×48 |
| 競技システム REGALIA | 32, 1008 | 32, 1008 | 16, 984 |
| ページの高さ | 1048 | 1048 | 1024 |

| contestant-signin | 1440 | 900 | 375 |
|---|---|---|---|
| □ 明暗のボタン | 1363, 8　45×32 | 823, 8　45×32 | 314.2, 8　44.8×32 |
| ログイン | 32, 92 | 32, 92 | 16, 76 |
| 競技に参加するDiscordアカウントでログインしてください。 | 32, 168 | 32, 168 | 16, 144 |
| □ Discordでログイン | 32, 216　185.2×48 | 32, 216　185.2×48 | 16, 216　185.2×48 |
| Discordでログイン | 56, 228 | 56, 228 | 40, 228 |
| 競技システム REGALIA | 32, 860 | 32, 860 | 16, 860 |
| ページの高さ | 900 | 900 | 900 |

| contestant-signup | 1440 | 900 | 375 |
|---|---|---|---|
| □ 明暗のボタン | 1363, 8　45×32 | 823, 8　45×32 | 314.2, 8　44.8×32 |
| 参加登録 | 32, 92 | 32, 92 | 16, 76 |
| 招待コード | 32, 168 | 32, 168 | 16, 144 |
| □ 招待コードの欄 | 32, 200　676×48 | 32, 200　621×48 | 16, 176　343×48 |
| 競技者名 | 32, 272 | 32, 272 | 16, 248 |
| 表示名 | 32, 376 | 32, 376 | 16, 352 |
| □ 登録する | 32, 480　676×48 | 32, 480　621×48 | 16, 456　343×48 |
| 登録する | 338, 492 | 310.5, 492 | 155.5, 468 |
| 競技システム REGALIA | 32, 860 | 32, 860 | 16, 860 |
| ページの高さ | 900 | 900 | 900 |

モバイルメニューを開いた状態。

| contestant-menu-open-filled | 375 |
|---|---|
| □ メニュー | 189, 48　170×504 |
| KERNEL PANIC | 205, 67 |
| 問題一覧 | 205, 123 |
| 提出履歴 | 205, 179 |
| 順位表 | 205, 235 |
| 大会案内 | 205, 291 |
| ページの高さ | 1936 |

| admin-signin | 1440 | 375 |
|---|---|---|
| ICTSC | 32, 9 | 16, 9 |
| REGALIA ADMIN | 112.2, 7 | – |
| □ 明暗のボタン | 1351, 8　57×32 | 302, 8　57×32 |
| ICTSC Admin | 32, 92 | 16, 92 |
| Discordの運営ロールでログインしてください。 | 32, 144 | 16, 144 |
| □ Discordでログイン | 32, 192　169.2×40 | 16, 216　169.2×40 |
| Discordでログイン | 48, 200 | 32, 224 |
| ページの高さ | 900 | 900 |

ヘッダーとメニューを含む。

| admin-overview | 1440 | 375 |
|---|---|---|
| ICTSC | 32, 9 | 16, 9 |
| REGALIA ADMIN | 112.2, 7 | – |
| □ 明暗のボタン | 1181.3, 8　45×32 | 220, 8　45×32 |
| Ops Admin | 1242.3, 15 | – |
| □ ログアウト | 1322, 8　86×32 | 273, 8　86×32 |
| 運営メニュー | 32, 100 | – |
| 概要（メニュー） | 32, 139 | 16, 67 |
| チーム（メニュー） | 32, 179 | 56, 67 |
| 競技設定（メニュー） | 32, 419 | 404, 67 |
| 概要（題） | 265.3, 92 | 16, 132 |
| 競技運営の状況を確認し、各管理画面へ移動できます。 | 265.3, 144 | 16, 184 |
| □ チームの札 | 265.3, 200　209.3×128 | 16, 264　163.5×128 |
| チーム（札） | 265.3, 219 | 16, 283 |
| 1 | 265.3, 241 | 16, 305 |
| 登録済みチームを管理 → | 265.3, 307 | 16, 371 |
| □ 参加者の札 | 498.7, 200　209.3×128 | 195.5, 264　163.5×128 |
| □ 回答の札 | 732, 200　209.3×128 | 16, 424　163.5×152 |
| □ 配信コンテンツの節 | 265.3, 376　1142.7×128 | 16, 624　343×144 |
| 配信コンテンツ | 265.3, 397 | 16, 637 |
| コンテンツへ → | 1321, 405 | 272, 645 |
| □ 配信中 | 265.3, 440　54×24 | 16, 680　54×24 |
| 有効な commit | 265.3, 483 | 16, 723 |
| aaaa… | 498.7, 484 | 195.5, 724 |
| ページの高さ | 900 | 900 |

| admin-teams | 1440 | 375 |
|---|---|---|
| チーム（題） | 265.3, 92 | 16, 132 |
| □ 1つ目の節 | 265.3, 200　1142.7×144 | 16, 264　343×136 |
| 登録済みチーム | 265.3, 221 | 16, 277 |
| 1 チーム | 1361.4, 229 | 312.5, 285 |
| コード | 265.3, 275 | 16, 331 |
| チーム（表） | 428.8, 275 | 99.5, 331 |
| 所属 | 833.7, 275 | 305.8, 331 |
| 定員 | 1306.3, 275 | 549.1, 331 |
| 12 | 265.3, 314 | 16, 370 |
| Existing Team | 428.8, 312 | 99.5, 368 |
| ICTSC University | 833.7, 312 | 305.8, 368 |
| □ 2つ目の節 | 265.3, 392　1142.7×624 | 16, 440　343×616 |
| チーム作成 | 265.3, 413 | 16, 453 |
| チームコード | 265.3, 456 | 16, 496 |
| □ チームコードの欄 | 265.3, 488　559.3×48 | 16, 528　343×48 |
| □ チームカラーの欄 | 265.3, 904　559.3×48 | 16, 944　343×48 |
| □ チームを作成 | 265.3, 976　128×40 | 16, 1016　128×40 |
| ページの高さ | 1160 | 1160 |

| admin-team-detail | 1440 | 375 |
|---|---|---|
| ← チーム一覧 | 265.3, 63 | 16, 111 |
| Existing Team（題） | 265.3, 92 | 16, 132 |
| 基本情報 | 265.3, 221 | 16, 253 |
| □ チームの色の札 | 1297.8, 221　110.2×34 | 248.8, 253　110.2×34 |
| チームコード | 265.3, 267 | 16, 299 |
| 12 | 498.7, 266 | 195.5, 298 |
| チーム名 | 265.3, 312 | 16, 344 |
| □ チーム名の欄 | 265.3, 344　559.3×48 | 16, 376　343×48 |
| □ チーム情報を保存 | 265.3, 728　160×40 | 16, 760　160×40 |
| メンバー | 265.3, 837 | 16, 853 |
| 表示名 | 265.3, 891 | 16, 907 |
| ユーザー名 | 740.1, 891 | 255, 907 |
| 招待 | 265.3, 1029 | 16, 1029 |
| □ 招待を作成 | 265.3, 1176　112×40 | 16, 1176　112×40 |
| 招待はありません。 | 265.3, 1272 | 16, 1272 |
| □ 削除の節 | 265.3, 1368　1142.7×144 | 16, 1360　343×160 |
| チームの削除 | 265.3, 1389 | 16, 1373 |
| □ チームを削除 | 265.3, 1472　130×40 | 16, 1480　130×40 |
| ページの高さ | 1656 | 1624 |

| admin-contestants | 1440 | 375 |
|---|---|---|
| 参加者一覧 | 265.3, 221 | 16, 277 |
| 1 / 1 人 | 1367.1, 229 | 318.1, 285 |
| 検索 | 265.3, 264 | 16, 320 |
| □ 検索の欄 | 265.3, 296　559.3×48 | 16, 352　343×48 |
| 参加者（表） | 265.3, 387 | 16, 443 |
| Discord ID | 740.1, 387 | 255.8, 443 |
| 操作 | 1136.3, 387 | 457.3, 443 |
| Alice | 265.3, 424 | 16, 480 |
| alice | 265.3, 452 | 16, 508 |
| Existing Team | 409.3, 436 | 89.3, 492 |
| 456789012345678901 | 740.1, 440 | 255.8, 496 |
| □ 代理ログイン | 1136.3, 432　98×32 | 457.3, 488　98×32 |
| ページの高さ | 900 | 900 |

| admin-scores | 1440 | 375 |
|---|---|---|
| ランキングの公開状態と… | 265.3, 144 | 16, 184 |
| □ 得点を再計算 | 265.3, 192　130×40 | 16, 280　130×40 |
| □ 最終得点を公開 | 407.3, 192　144×40 | 158, 280　144×40 |
| ランキング | 265.3, 285 | 16, 365 |
| □ 凍結中 | 1354, 288　54×24 | 305, 368　54×24 |
| 凍結時刻 | 265.3, 331 | 16, 411 |
| 2026/9/1 12:00:00 | 498.7, 330 | 195.5, 410 |
| 順位 | 265.3, 387 | 16, 467 |
| 1 | 265.3, 426 | 16, 506 |
| 問題別得点 | 265.3, 525 | 16, 589 |
| 素点 | 1182.9, 579 | 492, 643 |
| 減点 | 1318.3, 579 | 554.2, 643 |
| A01 Reliable DNS | 605.5, 616 | 198.7, 680 |
| ページの高さ | 900 | 900 |

| admin-deployments | 1440 | 375 |
|---|---|---|
| 再展開を要求 | 265.3, 221 | 16, 277 |
| 対象のチームと問題を選択してください。 | 265.3, 264 | 16, 320 |
| □ チームの欄 | 265.3, 336　559.3×48 | 16, 392　343×48 |
| □ ボタン | 265.3, 512　240×40 | 16, 568　240×40 |
| 再展開履歴 | 265.3, 621 | 16, 661 |
| Revision | 618.4, 675 | 197, 715 |
| Commit | 1046.5, 675 | 412.2, 715 |
| 操作 | 1292, 675 | 538, 715 |
| 該当する再展開履歴はありません。 | 265.3, 744 | 16, 784 |
| ページの高さ | 936 | 936 |

| admin-content | 1440 | 375 |
|---|---|---|
| 配信状態 | 265.3, 221 | 16, 301 |
| □ 配信中 | 1354, 224　54×24 | 305, 304　54×24 |
| 配信内容を更新 | 265.3, 357 | 16, 445 |
| Git commit SHA | 265.3, 440 | 16, 552 |
| □ コミットの欄 | 265.3, 472　559.3×48 | 16, 584　343×48 |
| □ ボタン | 265.3, 544　177×40 | 16, 656　177×40 |
| 競技セクション | 265.3, 653 | 16, 749 |
| day1 | 265.3, 744 | 16, 840 |
| 2026/9/1 18:00:00 | 933.5, 746 | 352.9, 842 |
| 問題（見出し） | 265.3, 845 | 16, 925 |
| Reliable DNS | 444.3, 936 | 107.7, 1016 |
| Network | 918.1, 936 | 352.4, 1016 |
| お知らせ（見出し） | 265.3, 1037 | 16, 1101 |
| 競技開始 | 265.3, 1128 | 16, 1192 |
| ページの高さ | 1304 | 1328 |

| admin-content-problem | 1440 | 375 |
|---|---|---|
| ← コンテンツ一覧 | 265.3, 63 | 16, 111 |
| A01: Reliable DNS | 265.3, 92 | 16, 132 |
| 表示する版 | 265.3, 221 | 16, 277 |
| □ コミットの欄 | 265.3, 296　559.3×48 | 16, 352　343×48 |
| 問題情報 | 265.3, 477 | 16, 517 |
| カテゴリ | 265.3, 523 | 16, 563 |
| Network | 498.7, 520 | 195.5, 560 |
| 再展開ルール | 265.3, 747 | 16, 835 |
| 問題本文 | 265.3, 837 | 16, 957 |
| Restore service | 265.3, 881 | 16, 1001 |
| 問題解説 | 265.3, 981 | 16, 1085 |
| 解説 | 265.3, 1025 | 16, 1129 |
| DNSを復旧します。 | 265.3, 1060 | 16, 1164 |
| ページの高さ | 1232 | 1296 |

| admin-settings | 1440 | 375 |
|---|---|---|
| ルール（見出し） | 265.3, 221 | 16, 277 |
| rule.md | 509.3, 267 | 260, 323 |
| E2E rule | 265.3, 305 | 16, 385 |
| ランキング凍結 | 265.3, 405 | 16, 469 |
| ranking_freeze_at | 658.4, 451 | 149.1, 539 |
| 現在の凍結時刻 | 265.3, 491 | 16, 603 |
| 2026/9/1 12:00:00 | 498.7, 490 | 195.5, 602 |
| ページの高さ | 900 | 900 |

| admin-submissions | 1440 | 375 |
|---|---|---|
| 回答を絞り込む | 265.3, 225 | 16, 281 |
| 問題（複数選択可） | 265.3, 272 | 16, 328 |
| □ 問題の欄 | 265.3, 304　559.3×144 | 16, 360　343×144 |
| □ チームの欄 | 848.7, 304　559.3×144 | 16, 552　343×144 |
| 直近20分のみ | 293.3, 475 | 44, 715 |
| 満点回答を表示 | 408.5, 475 | 159.1, 715 |
| □ 条件をクリア | 604.5, 464　130×40 | 16, 752　130×40 |
| □ 採点待ちの列 | 265.3, 552　364.9×336 | 16, 832　300×336 |
| 採点待ち | 265.3, 569 | 16, 849 |
| 0 件 | 600.1, 573 | 285.9, 853 |
| 該当する回答はありません。 | 265.3, 640 | 16, 920 |
| □ 採点完了の列 | 1043.1, 552　364.9×336 | 648, 832　300×336 |
| □ 札 | 1043.1, 616　364.9×256 | 648, 896　300×256 |
| A01: Reliable DNS | 1059.1, 632 | 664, 912 |
| Existing Team / #1 | 1059.1, 667 | 664, 947 |
| 2026/9/1 12:00:00 | 1059.1, 700 | 664, 980 |
| 72 / 100 | 1059.1, 732 | 664, 1012 |
| 自分の担当 | 1059.1, 767 | 664, 1047 |
| 移動先 | 1059.1, 803 | 664, 1083 |
| □ 移動先の欄 | 1059.1, 824　82×32 | 664, 1104　82×32 |
| □ 自分が引き受ける | 1149.1, 824　114×32 | 754, 1104　114×32 |
| ページの高さ | 984 | 1232 |

| admin-submission-detail | 1440 | 375 |
|---|---|---|
| ← 採点一覧 | 265.3, 63 | 16, 111 |
| A01 / Team 12 / #1 | 265.3, 92 | 16, 132 |
| 2026/9/1 12:00:00 | 430.5, 145 | 181.2, 185 |
| □ 分数の札 | 601.7, 144　127.2×24 | 24, 208　127.2×24 |
| 現在の得点: | 265.3, 204 | 16, 264 |
| 72 / 100 | 354.2, 205 | 104.9, 265 |
| 担当: | 455, 204 | 16, 304 |
| 123456789012345678 | 495.9, 205 | 56.9, 305 |
| □ 自分が引き受ける | 692.7, 200　142×32 | 16, 344　142×32 |
| □ 1枚目の見出し | 265.3, 256　259.6×48 | 16, 400　343×48 |
| 提出時点の問題 | 277.3, 268 | 28, 412 |
| □ 1枚目の「閉じる」 | 466.9, 264　46×32 | 301, 408　46×32 |
| □ 提出時点の版を表示中 | 281.3, 320　138×24 | 32, 464　138×24 |
| Restore service | 281.3, 374 | 32, 518 |
| 問題解説 | 298.3, 408 | 48.9, 552 |
| □ 2枚目 | 530.9, 256　621.8×630 | 16, 616　343×344 |
| 回答（見出し） | 543.9, 268 | 29, 628 |
| □ 回答の見出しの枠 | 547.9, 320　588.8×80 | 33, 680　310×120 |
| 提出された回答 | 564.9, 339 | 50, 699 |
| 今回の回答 #1 | 564.9, 357 | 50, 717 |
| □ Markdown をコピー | 983.4, 344　136.3×32 | 50, 752　136.3×32 |
| □ 1行目の番号 | 548.9, 400　42×32 | 34, 800　42×32 |
| # 回答 | 598.9, 407 | 84, 807 |
| 今回の回答を Markdown で表示 | 564.9, 520 | 49.9, 920 |
| □ 3枚目 | 1158.7, 256　249.3×630 | 16, 960　343×576 |
| 得点 | 1175.7, 320 | 33, 1024 |
| □ 得点の欄 | 1175.7, 352　216.3×48 | 33, 1056　310×48 |
| □ 全体コメントの欄 | 1175.7, 456　216.3×112 | 33, 1160　310×112 |
| □ 採点結果を送信 | 1175.7, 592　216.3×48 | 33, 1296　310×48 |
| 採点履歴 | 1175.7, 665 | 33, 1369 |
| 82 | 1199.7, 713 | 57, 1417 |
| 初回採点 | 1199.7, 776 | 57, 1480 |
| ページの高さ | 982 | 1600 |

前の回答との差分を出し、4行目を選んでコメントの欄を開いた状態。

| admin-submission-diff | 1440 | 375 |
|---|---|---|
| A01 / Team 12 / #2 | 265.3, 92 | 16, 132 |
| □ 2枚目 | 530.9, 256　621.8×872 | 16, 616　343×584 |
| □ 回答の見出しの枠 | 547.9, 320　588.8×176 | 33, 680　310×288 |
| 提出された回答 | 564.9, 339 | 50, 699 |
| 今回の回答 #2 | 564.9, 357 | 50, 717 |
| □ Markdown をコピー | 816.4, 344　136.3×32 | 50, 752　136.3×32 |
| □ 差分（選んだ側） | 960.7, 344　50×32 | 50, 792　50×32 |
| □ 今回の回答のみ | 1010.7, 344　109×32 | 100, 792　109×32 |
| 比較する回答 | 564.9, 419 | 50, 859 |
| □ 比べる回答の欄 | 564.9, 448　220×32 | 50, 888　220×32 |
| 過去 #1 · 点 | 856.2, 439 | 50, 931 |
| 72 / 100（比べる回答） | 908.7, 440 | 102.5, 932 |
| 2026/9/1 12:00:00（比べる回答） | 997.3, 440 | 191.1, 932 |
| □ 版の行 | 547.9, 496　588.8×40 | 33, 968　310×40 |
| 過去 #1 → 今回 #2 | 564.9, 507 | 50, 979 |
| +2 | 1078.9, 508 | 285.2, 980 |
| −1 | 1105.3, 508 | 311.6, 980 |
| □ 区切りの行 | 548.9, 536　586.8×40 | 34, 1008　308×40 |
| @@ -1,3 +1,4 @@ | 560.9, 548 | 46, 1020 |
| □ 1行目の今の番号 | 590.9, 576　42×32 | 76, 1048　42×32 |
| # 回答 | 662.9, 583 | 148, 1055 |
| □ 減った行 | 548.9, 640　586.8×32 | 34, 1112　308×32 |
| 設定を修正しました。 | 662.9, 647 | 148, 1119 |
| 設定を直しました。 | 662.9, 679 | 148, 1151 |
| □ 選んだ行 | 548.9, 704　586.8×32 | 34, 1176　308×32 |
| 再起動も行いました。 | 662.9, 711 | 148, 1183 |
| □ コメントの欄 | 676.9, 736　450.8×328 | 162, 1208　172×368 |
| 4 行目へのコメント | 685.9, 747 | 171, 1219 |
| □ コメントの記入欄 | 685.9, 776　432.8×240 | 171, 1248　154×280 |
| □ コメントを破棄 | 685.9, 1024　102×32 | 171, 1536　102×32 |
| 今回の回答を Markdown で表示 | 564.9, 1088 | 49.9, 1600 |
| 採点履歴はありません。 | 1175.7, 736 | 33, 1680 |
| ページの高さ | 1224 | 1824 |
