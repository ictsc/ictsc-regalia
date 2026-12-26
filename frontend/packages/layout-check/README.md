# layout-check

描画後の画面が、宣言したレイアウトを守っているかを Playwright で調べます。DOM だけを読むので、
何で作ったサイトかを問いません。スコアサーバの寸法や部品名は、ここには書きません。

```ts
const layout = defineLayout({
  module: 8,
  columns: {
    container: "main",
    count: { 0: 4, 761: 8, 1001: 12 },
    gutter: { 0: 16, 761: 24 },
  },
  typeSizes: [12, 16, 20, 32, 48],
  onColumns: [{ selector: "h1", from: 0 }],
  rows: [{ row: "a.row", cells: [".id", ".title"], centeredFrom: 761 }],
  mayCut: [".title"],
  ignore: ["svg"],
});

await expectLayout(page, layout);
```

| 規則        | 報告するもの                                                                 |
| ----------- | ---------------------------------------------------------------------------- |
| `edge`      | 上下の端が `module` に乗らない箱と罫線（影やグラデーションで引いた線も含む） |
| `column`    | 列の線から始まらない `onColumns` の要素                                      |
| `baseline`  | 同じ行の `cells` で、文字の下端が揃わないもの                                |
| `center`    | `centeredFrom` 以上の画面幅で、文字が行の高さの中央にない行                  |
| `overlap`   | 同じ行の `cells` で、重なっているもの                                        |
| `type-size` | `typeSizes` にない文字サイズ                                                 |
| `cut`       | 途中で切れている文字（`mayCut` を除く）                                      |
| `spill`     | 画面の横にはみ出したページ                                                   |

`columns` の数は「この画面幅から上」の値です。画面幅、ブラウザ、操作後の状態は、テストの側で
変えてから `expectLayout` を呼びます。スコアサーバの宣言は `e2e/support/grid.ts`、この道具自体の
テストは `e2e/layout-check.spec.ts` にあります。
