# イベントの追加・更新（ingest）

毎日の更新は、JSON を用意して本番DBへ直接 upsert します。**再デプロイは不要**で、反映は次のアクセスから。

```bash
# 1. まず dry-run（何も書き込まない。追加/更新/変更なしの一覧が出る）
DATABASE_URL='postgres://…' npm run ingest -- events.json --dry-run
# 2. 問題なければ本番へ反映
DATABASE_URL='postgres://…' npm run ingest -- events.json
```

- `DATABASE_URL` は Vercel の本番と同じ Neon の接続文字列（pooled で可）。未設定だとローカルの SQLite（`data/anikura.db`）に書き込みます。ログや履歴に値を残さないでください。
- `DATABASE_URL` が環境変数に無ければ、スクリプトが `.env.local` を読み込みます（シングルクォート・ダブルクォート付きの値も可）。
- ホスト名が `*.neon.tech` のときは、TCP 5432 ではなく **HTTPS（Neon の HTTP ドライバ `@neondatabase/serverless`）** で接続します。5432 番ポートが塞がれている環境でも動きます。`ANICLUB_DB_HTTP=0` を付けると TCP を使います。接続先はログの `Neon HTTP` 表示で確認できます。
- 入力に1件でも不備があると、**何も書き込まず**エラー一覧を出して終了します（終了コード 1）。
- 何度流しても同じ結果になります（冪等）。

## 重複の判定（上から順に照合して、見つかれば更新）

1. `id`（または `slug`）が同じ
2. `sourceUrl` が同じ投稿（x.com / twitter.com、大文字小文字、`?s=…` 等の違いは無視）
3. `title` + `date` が同じ（全角半角・空白・記号の違いは無視）

更新時は、JSON にある**空でない値だけ**で上書きします（空欄で既存値が消えることはありません）。例外として `flyerUrl` は、既存の行にフライヤーが無いときだけ設定します。

## JSON 形式

- スキーマ: [`docs/ingest.schema.json`](./ingest.schema.json)　例: [`docs/ingest.example.json`](./ingest.example.json)
- トップレベルは配列、または `{ "events": [ … ] }`。

| キー | 必須 | 内容 |
|---|---|---|
| `title` | ✔ | イベント名（告知に書かれたもの） |
| `date` | ✔ | `YYYY-MM-DD`（深夜開催は開始日） |
| `id` / `slug` | | 英数字・`_`・`-`。省略時は `sourceUrl` から `x-<投稿ID>`、無ければ title+date のハッシュ |
| `start` / `end` | | `HH:MM`。`24:00〜29:59` も可（`openTime` / `closeTime` でも可） |
| `venue` / `area` | | 告知にある会場名 / 地域（渋谷・秋葉原・名古屋など） |
| `region` | | 下記の地域。省略時は venue/area から自動判定 |
| `price` / `djs` / `tags` / `description` / `ticketUrl` | | 告知に**書かれていることだけ**。無いものは省略（創作しない） |
| `sourceUrl` | | 告知ポストの URL（`https://x.com/<user>/status/<id>`）。「出典」リンクになる |
| `flyerUrl` | | `https://pbs.twimg.com/media/….jpg` をそのまま指定可。リポジトリへの保存は不要 |
| `post` | | 出典ポストの内容（下記）。個別ページに引用カードとして表示 |

`post`:

| キー | 内容 |
|---|---|
| `text` | ポスト全文。長文ポストは API の `note_tweet.text` を使う。`t.co` は展開し、`pic.x.com` の画像リンクは除く |
| `authorName` / `authorHandle` | 表示名 / @ID（`@` 無し） |
| `authorAvatar` | `profile_image_url`（`_normal` → `_bigger` にすると大きい） |
| `createdAt` | ISO 8601（API の `created_at` のまま） |
| `images` | `pbs.twimg.com` の画像URL（最大4枚） |

## 地域（region）のルール

会場・都市が告知に書かれているものだけで判定します。不明なら未設定（「すべて」にだけ出る）。

| region | 含まれる地域 |
|---|---|
| 北海道 | 北海道（札幌など） |
| 東北 | 青森・岩手・宮城・秋田・山形・福島（仙台・盛岡など） |
| 関東 | 東京・神奈川・埼玉・千葉・茨城・栃木・群馬・**山梨（甲府）** |
| 東海 | 愛知・岐阜・三重・静岡（名古屋など） |
| 関西 | 大阪・京都・兵庫・奈良・滋賀・和歌山 |
| 中国・四国 | 鳥取・島根・岡山・広島・山口・徳島・香川・愛媛（松山）・高知 |
| 九州 | 福岡・佐賀・長崎・熊本・大分・宮崎・鹿児島 |
| 沖縄 | 沖縄（那覇・浦添など） |
| その他 | 上のどれにも当たらない地域（新潟・長野など）。該当イベントが無いとチップは出ない |

自動判定の語句は `src/lib/regions.ts` の `RULES` です。

## 過去のイベント

`date` が今日（JST）より前のイベントは、一覧の既定表示から外れます（「過去も表示」または過去の月を開くと表示）。個別ページ・URL はそのまま見られます。削除はしません。

## 毎日の流れ（例）

1. X で告知を探し、告知ポストごとに上の形式で JSON を作る（`post` は X API の `get_posts_by_ids` の結果から）。
2. `npm run ingest -- events.json --dry-run` で内容を確認。
3. `npm run ingest -- events.json` で本番へ反映。


## 会場（venue）の調べ方

目的は「会場不明」を減らすこと。推測で埋めず、実際に見つかった記載だけを使う。

1. 告知ポスト本文（長いポストは note_tweet の全文）を読む。会場 / 場所 / PLACE / at / @ / 📍 / 🏠 / in / 〇〇にて の行、会場アカウントへのメンション（例: 場所：@blue_belton、📍@barguild_info）を見る。
2. 本文に無ければ、同じアカウントのスレッド・リプライ、引用ポスト、同じイベントについての主催者の他の告知を見る。
3. フライヤー画像に会場が書かれていればそれを使う（画像を開いて確認する）。
4. ポスト内のリンク（ツイプラ twipla.jp など）の「場所」「会場」欄、主催者プロフィールの「開催場所→…」も根拠になる。
5. 会場アカウントのメンションは、そのアカウントのプロフィール名（例: @tsukiyume_info → 月あかり夢てらす）に置き換える。
6. 都市名・地域名だけ（「渋谷」など）は会場にしない。どこにも書かれていなければ空欄のままにする。
7. 表記は既知の会場名に揃える（例: 📍or MIYASHITA PARK → MIYASHITA PARK、リレーション → RELATION、#月夢 は画像に 月あかり夢てらす とあればそちら）。先頭の記号や崩れた文字は取り除く。

## 重複の判定

同じ日付で、タイトルが似ている（大文字小文字・全角半角・かな/ローマ字表記の違い、vol. などの回番号を無視、片方がもう片方を含む）場合は同じイベントとみなし、新規追加せず既存の行の空欄だけを埋める。結果は ~ merged として表示される。回番号が両方にあって異なる場合（Vol.50 と Vol.51）は別イベント扱い。

## 3本立てクロール（候補集め）

`npm run crawl`（= `node scripts/crawl-sources.mjs`）で、会場のスケジュール・ツイプラのキーワード検索から今日（JST）以降のイベントを集め、DB にまだ無いものだけを `ingest/crawl-candidates.json` に書き出します（DB は読み取りのみ、`ingest/` は git 管理外）。

- 取得元の一覧は `scripts/sources.json`。`venues` はスケジュールを取得・解析できる会場（MOGRA、nagomix、Bar Guild（大阪日本橋）、月あかり夢てらす、なんばMILULARI、渋谷R LOUNGE、名古屋 club JB'S、秋葉原あるけみすと、IV AKIHABARA）、`twiplaQueries` はツイプラ検索キーワード（アニクラ、ボカクラ、アニソンDJ、ボカロDJ、VTuber、ボカロ）、`xAccounts` は X API で実在を確認した会場・主催者・DJ のアカウントです。
- 1取得あたりのタイムアウトは8秒、全体は約25秒で打ち切ります。取得元ごとのエラーはその取得元だけに表示し、他は続けます。
- DB との照合は同じ日付＋正規化タイトル、または URL（ツイプラのイベントID）で行い、照合結果と取得元ごとの件数を表示します。候補は登録前に人が確認し、上の形式の JSON にして `npm run ingest` で反映してください。
- `node scripts/crawl-sources.mjs --print-x-queries` で、`xAccounts` から作った X 検索クエリ（`from:… OR …`、512文字以内に分割）を表示します。`--json` で結果全体を標準出力へ、`--no-db` で DB 照合を省略、`--today=YYYY-MM-DD` で基準日を指定できます。

重複判定の補足: タイトルの一部一致では、漢字を落とさずに比べます（「アニクラLINK」と「アニクラ高取」は別イベント）。また、片方が「アニクラ」「ボカクラ」のような一般的な名前だけの場合は、それが含まれるだけでは同じイベントとみなしません。
