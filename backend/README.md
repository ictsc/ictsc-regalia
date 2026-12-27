# Backend

`openapi.json` を唯一のAPI契約として実装したGo HTTP APIです。transportは
`oapi-codegen` のstrict Chi server、永続化はPostgreSQL、sessionとdeployment
SSEのPub/SubはRedisを使用します。

## 生成

OpenAPIを変更したときはリポジトリルートで実行します。

```sh
task generate
```

Go側の生成物は `internal/transport/api/api.gen.go`、TypeScript側は
`frontend/packages/api/src/schema.d.ts` です。生成後に同じコマンドを再実行し、
生成差分が増えないことを確認してください。

## Docker Composeで起動

`.env.example`をコピーして、ローカル用の設定を用意します。

```sh
cp backend/.env.example backend/.env.local
```

Discord認証を使用する場合は、`.env.local`にclient ID、client secret、
contestant/adminのredirect URIを設定します。`.env.local`はGitの管理対象外です。

```sh
docker compose --env-file backend/.env.local -f backend/compose.yaml up --build --wait
```

競技時間と再回答可能までの時間を固定するデモモードは、起動時に環境変数で
切り替えます。

```sh
ICTSC_DEMO_MODE=true docker compose --env-file backend/.env.local -f backend/compose.yaml up -d --build --wait
```

無効に戻す場合は`ICTSC_DEMO_MODE=false`で同じコマンドを実行します。この設定は
frontendコンテナの起動時に反映されるため、値を変えた場合はコンテナを再作成して
ください。URLのクエリでは切り替わりません。

frontendをローカルで起動する場合も同じ環境変数を使用できます。

```sh
cd frontend
ICTSC_DEMO_MODE=true pnpm --filter @ictsc/competition dev
```

- 競技者SPA: <http://100.96.0.22:3000/>
- Admin SPA: <http://100.96.0.22:3000/admin/>
- API: <http://100.96.0.22:8080/api/v1/health>

空の開発DBにサンプル大会（3チーム、4参加者、6問題、9回答、5採点）を投入するには、
リポジトリルートで `task dev-seed` を実行します。既存のチーム・問題・回答があるDBでは
エラーになり、データを変更しません。開発fake modeの仮ログインを設定している場合、
`preview-contestant` でチーム・アルファの参加者画面を確認できます。
Discord認証を設定している場合、投入した仮Discord IDでは直接ログインできません。
運営画面の参加者一覧から代理ログインしてください。

`task` がない環境では、リポジトリルートで次を実行できます。

```sh
docker compose -f backend/compose.yaml exec -T postgres psql -v ON_ERROR_STOP=1 -U ictsc -d ictscore < backend/scripts/seed-dev.sql
```

ComposeのAPIは開発fake modeで外部Discord/GitHub/SState adapterを無効化しますが、
PostgreSQLとRedisは実サービスを使用します。旧schema用volumeは削除せず、
`postgres-openapi-data` と `redis-openapi-data` を新規使用します。旧データの移行は
行いません。

依存サービスだけを起動し、APIをホスト上で実行する場合はリポジトリルートで
次を実行します。

```sh
task dev-backend-local
```

`scripts/dev-exec` がComposeの動的ポートから `ICTSC_DATABASE_URL` と
`ICTSC_REDIS_URL` を設定します。

## 設定

設定値は起動時に一括検証されます。雛形は `.env.example` にあります。本番では
`ICTSC_DEV_FAKE_MODE=false` とし、少なくとも次を設定します。

- PostgreSQL / Redis URL
- 許可するsame-originのOriginとSecure Cookie
- Discord client、callback URI、Admin guild/role ID
- GitHub Actions OIDCのissuer/audience/repository/ref/workflow refとAPI token
- SState request/callback用Bearer token、base URL、callback base URL

本番のURLはHTTPSのみ許可されます。mutationはブラウザsession利用時にOriginを
検証し、SState callbackだけは固定Bearerで認証します。

## SSE（リアルタイム更新）の接続数上限

SSEの同時接続数は、**APIインスタンス（Pod）ごとにプロセス内で**数えます。
Redisなどの共有状態は使いません。

| 環境変数 | 既定 | 対象 |
|---|---|---|
| `ICTSC_SSE_MAX_STREAMS_PER_CONTESTANT` | 6 | 参加者1アカウント（展開と回答の合計。表示中の問題タブ1枚で2本使うため3枚分。非表示のタブは接続を閉じる） |
| `ICTSC_SSE_MAX_STREAMS_PER_ADMIN` | 10 | 運営1アカウント（Discord IDごと。なりすまし閲覧も運営本人の枠） |
| `ICTSC_SSE_MAX_STREAMS_PER_INSTANCE` | 600 | インスタンス全体の安全弁 |

- アカウントの上限を超えた新しい接続は `429 stream_limit_exceeded`、インスタンスの
  上限を超えた接続は `503 stream_capacity_exceeded` で拒否し、どちらも
  `Retry-After: 10` を返します。開いている接続を切断して空きを作ることはしません。
- 数はインスタンスごとなので、**1アカウントが実際に持てる最大数は「上限 × インスタンス数」**
  です（2 Podなら参加者は最大12本）。これは仕様です。
- 枠は、HTTP応答が最後の書き込みを終えてから戻ります（エラーやパニックで終わった
  接続も同じ）。シャットダウンが始まると、DBの応答待ちを含めて接続を終わらせて
  枠を返します。
- SSEの書き込み（15秒ごとのkeepaliveを含む）には30秒の期限があり、読まなく
  なった相手への書き込みはそこで失敗して接続を閉じます。
- **クライアントの消失を誰が検出するか**
  - ブラウザと直結している場合：ブラウザが接続を閉じればAPIはすぐ検出して
    枠を返します。黙って消えた（回線断など）場合は、keepaliveの送信がACKされず、
    カーネルのTCP再送タイムアウト（Linux既定で約15分）で接続がエラーになった
    時点で検出します。それより先に送信バッファが埋まれば、上の書き込み期限で
    検出します。
  - Envoy Gateway経由の場合：APIのTCPの相手はEnvoyなので、ブラウザの消失を
    検出するのはEnvoyです。Envoyがクライアント側の切断を検出して上流の接続を
    閉じた時点で、APIは枠を返します。Envoyがクライアントの消失を有限時間で
    検出する設定（下流のTCP keepaliveやidle timeout。SSEはkeepaliveで通信が
    続くため、stream idle timeoutだけでは検出できない場合があります）を
    Gateway側で確認してください。
- 移行期間の注意：運営Discord IDを記録する前に発行されたなりすましセッションは、
  運営の表示名で別枠として数えます。そのため、この変更の配備後、旧形式の
  セッションが切れるまでの最大8時間（`AdminTTL`）は、同じ運営が通常の枠とは別に
  最大で上限分の接続を持てます。
- `0` を設定するとその上限は無効になります。

## OpenTelemetry

APIはOpenTelemetryのtraceとmetricをOTLPで送信できます。設定は標準の
`OTEL_*` 環境変数だけで行い、`OTEL_EXPORTER_OTLP_ENDPOINT` などのexport設定が
1つもない場合（ローカル開発やテスト）は何も送信しません。`OTEL_SDK_DISABLED=true`
で明示的に無効化できます。

ictsc-k8s-infraのクラスタでは、`telemetry` namespaceのノードローカルcollector
（`otlp` Service）へ送ります。collectorがk8s属性を付与し、traceはMackerelへ、
metricはPrometheusへ転送されます。

```sh
OTEL_EXPORTER_OTLP_ENDPOINT=http://otlp.telemetry:4317
OTEL_EXPORTER_OTLP_PROTOCOL=grpc            # http/protobufなら :4318
OTEL_METRIC_EXPORT_INTERVAL=15000
OTEL_SERVICE_NAME=ictsc-regalia-api         # 省略時の既定値
```

計装対象は次のとおりです。

- HTTP server: span名は `GET /api/v1/teams/{team_id}` のようなroute単位。
  `/api/v1/health` は記録しません。受信した `traceparent` を引き継ぎます。
- PostgreSQL（pgx）のquery spanとconnection pool metric
- Redisのcommand spanとconnection pool metric
- Discord / GitHub / SState / rstateへのHTTP client span
- Go runtime metric

ローカルで出力を確認する場合は `OTEL_TRACES_EXPORTER=console` と
`OTEL_METRICS_EXPORTER=console` を指定します。

## テスト

```sh
cd backend
go test -race ./...
go vet ./...
```

PostgreSQL/Redis integration testはTestcontainersを使うため、Docker engineが必要です。
Dockerなしでunit/contract testだけを実行する場合は `go test -short ./...` を使います。

## チームカラーのマイグレーション

既存DBにはAPI更新前に `db/migrations/0002_team_color.sql` を適用します。新規Compose DBは `db/migrations/` のSQLを番号順に実行します。`Team.color` は管理画面から17色のパレットで設定し、未設定時は `#A6E35F` です。

PostgreSQL統合テストは通常Dockerを起動します。Dockerを使用できない場合は、空の使い捨てDBのURLを `ICTSC_TEST_DATABASE_URL` に設定して `go test ./internal/infra/postgres -count=1` を実行できます。指定DBに全マイグレーションとテストデータを作成します。

## 採点ワークフロー

既存DBにはAPI更新前に `db/migrations/0004_answer_workflow.sql` を適用します。既存の採点済み回答は「採点完了」として移行します。問題 frontmatter の `default_grader_discord_id` は任意の Discord ID 文字列で、回答の担当には提出時点の問題版にある値を使います。採点画面で担当を自分に変更した回答は、その上書きが優先されます。

回答の行ごとの採点コメントを使う場合は、続けて `db/migrations/0005_marking_line_comments.sql` を適用します。行番号は回答Markdownの原文を改行で分けた1始まりの番号です。既存の採点履歴は行コメントなしで保持します。

## コンテンツリポジトリと画像

コンテンツはICTSCのマスタリポジトリと同じ配置（`schedule.yaml`・`problems/*.problem.md`・`notices/*.md`・`images/*`）から読みます。詳細は `docs/content-repository-contract.md` を参照してください。`schedule.yaml` の場所は `ICTSC_GITHUB_SCHEDULE_PATH` で変更できます（旧 `ICTSC_GITHUB_MANIFEST_PATH` は廃止）。画像を保存するため、既存DBには `db/migrations/0006_content_assets.sql` を適用します。

## 回答の文字数制限とログ添付

問題 frontmatter の `answer_max_length`（省略時3000文字、改行は数えない）で回答の長さを制限し、`allow_attachments: true` の問題では回答にテキストのログを添付できます。添付は1回答3ファイル・各1 MiBまで、`.txt` / `.log` の UTF-8 テキストだけで、回答と同じリクエストで送り、回答と同じトランザクションで保存します。画面ではHTMLとして描画せずプレーンテキストで表示し、ダウンロードはブラウザ内で作るファイルで行います。リクエスト本文はAPIとnginxの両方で8 MiBまでです。既存DBには `db/migrations/0007_answer_attachments.sql` を適用します。

## 二次予選の再展開（rstate）

二次予選モードでは再展開をrstateへ依頼し、rstateが返したjob IDを再展開ごとに保存してその状態を問い合わせます。既存DBにはAPI更新前に `db/migrations/0008_deployment_job_id.sql` を適用します。既存の再展開はjob IDなしのまま残ります。設定は `../docs/rstate-integration.md` を参照してください。

チーム番号は1〜99です（rstateのworkspaceがteam01から始まるため）。既存DBにはAPI更新前に `db/migrations/0009_team_code_one.sql` を適用します。

## 二次予選モード

`ICTSC_SECONDARY_QUALIFIER_MODE=true` で、競技終了後に各チーム・問題の最新回答だけを採点し、最終公開まで競技者に採点結果と順位を返しません。順位凍結は使わず、`schedule.yaml` はスケジュール1つ、問題は `submissionable_schedules` なしで書きます。開発モード（`ICTSC_DEV_FAKE_MODE=true`）では、管理画面の競技設定から競技前・競技中・競技後を切り替えられます。

二次予選モードでは最新回答だけが採点されるため、回答の提出間隔は20分ではなく、二重送信を防ぐための短い間隔になります。既定は60秒で、`ICTSC_SECONDARY_QUALIFIER_ANSWER_INTERVAL_SECONDS`（0以上86400以下の整数、秒）で変えられます。`0`で間隔なしです。二次予選モード以外では、この値に関係なく20分です。

## Web Push

競技者向けのお知らせはWeb Pushで配信できます。VAPID鍵は一度だけ生成し、公開鍵と秘密鍵を同じ組み合わせのまま使います。

```sh
cd backend
go run ./cmd/vapid-keygen
```

出力された値を`ICTSC_WEB_PUSH_VAPID_PUBLIC_KEY`と`ICTSC_WEB_PUSH_VAPID_PRIVATE_KEY`へ設定し、連絡先を`ICTSC_WEB_PUSH_VAPID_SUBJECT`へ`mailto:admin@example.com`の形式で設定します。秘密鍵はSecretで管理し、Gitへ追加しません。

APIは公開時刻を迎えたお知らせを15秒ごとに確認し、購読後に公開されたものを各ブラウザへ一度だけ配信します。

APIは主要ブラウザのpush serviceにだけ送信します。登録できるendpointは次のホストのport 443に限られ、それ以外は登録時に422で拒否します。許可リストの導入前や設定変更前に保存された許可外の購読は削除せず配信対象から外して保持し、そのホストを許可すると次回から配信します。購読を自動で削除するのは、push serviceが404または410を返したときだけです。

| ホスト | ブラウザ |
| --- | --- |
| `fcm.googleapis.com` | Chrome、Chromium系ブラウザ |
| `*.push.services.mozilla.com` | Firefox |
| `*.push.apple.com` | Safari (macOS / iOS) |
| `*.notify.windows.com` | Edge (Windows) |

他のpush serviceを使うブラウザを許可するときは、運営が信頼する配信用ホストの名前を`ICTSC_WEB_PUSH_EXTRA_ALLOWED_HOSTS`へカンマ区切りで追加します。追加ホストは完全一致で照合し、ワイルドカードは使えません。国際化ドメインはpunycode (`xn--`) で書きます。既定の一覧は置き換えず、IPアドレス、ドメインを含まない名前、空のラベルや末尾のドットを含む名前は起動時にエラーになります。登録時に拒否したホストは`reject Web Push subscription`、配信を保留したホストは`hold Web Push subscriptions`としてログに出ます。

送信時は名前解決後と接続直前に宛先IPを検査し、loopback、private、link-local、CGNAT、multicast、IANAの特殊用途範囲、IPv6のグローバルユニキャスト割り当て (`2000::/3`) 外のアドレスへは接続しません。既知のNAT64プレフィックス (`64:ff9b::/96`、`64:ff9b:1::/48`) も拒否しますが、ネットワーク固有のNAT64プレフィックスやクラスタ内で使う公開アドレスはアプリケーションから識別できないため、egress制御 (NetworkPolicy等) で補ってください。HTTP proxyの環境変数は使わず、redirectも辿りません。1回の送信は15秒で打ち切り、エラーにはホスト名とエラーの種別だけを出します。

## 保護された開発プレビュー

fake mode で Discord client ID/secret を空にし、admin guild/role ID と
contestant/admin redirect URI を設定すると、開発専用の仮ログインを利用できる。
外部公開時は必ず運営だけを許可する認証 Gateway で全経路を保護すること。
仮ユーザーは `preview-admin` / `preview-contestant` の共有IDで、実際のDiscord認証、
GitHubコンテンツ同期、SState操作は行わない。本番では利用しない。

## 参加者のDiscordサーバー所属制限

`ICTSC_DISCORD_CONTESTANT_GUILD_ID` にサーバーIDを設定すると、参加者ログインでも
`guilds.members.read` を要求し、そのサーバーへの所属を確認する。非所属やDiscord APIの
取得失敗ではログインさせない。空の場合は従来どおり参加者の所属を制限しない。
運営ログインは引き続き admin guild と運営ロールの両方を要求する。
これはログインの制限で、チーム紐付けや登録時の招待コード要件は変更しない。
所属はログイン時に確認するため、脱退しても発行済みセッションは期限まで有効。
