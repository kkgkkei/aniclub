# animeclubch_

アニソン・ボカロ・VTuber系クラブイベント（アニクラ）のカレンダーです。

スマホで開き、日付ごとにイベントを見て、ログインなしで「JOIN」「CHECK」を付けられます。

掲載しているイベントは、X の告知ポストに書かれていた内容だけをもとにした実在のイベントです。各イベントページの「出典」から元の告知を開けます。告知に書かれていない会場・時間・料金などは空欄（「未掲載」）のままにしています。

- フォント: 見出し・数字は JetBrains Mono（`next/font/google`）と M PLUS 1 Code、本文は Zen Kaku Gothic New。
- 24:00〜29:59 の時刻は「翌朝」を表します（例: `22:30-28:20` は翌 4:20 まで）。

## ローカル

```bash
cp .env.example .env.local
```

`.env.local` の `ADMIN_PASSWORD` と `ADMIN_SESSION_SECRET` を自分の値に変えてから:

```bash
npm install
npm run dev
```

`DATABASE_URL` が空なら `data/anikura.db`（SQLite）を使います。初回起動時にテーブル作成と実在イベントの投入を行います。

- 公開ページ: http://localhost:3000
- 管理画面: http://localhost:3000/admin
- カレンダー購読: http://localhost:3000/calendar.ics

手動で流す場合:

```bash
npm run db:migrate
npm run db:seed
```

## デプロイ手順

コードはいじらず、GitHub のリポジトリを Vercel に取り込みます。

1. [Neon](https://neon.tech) か [Supabase](https://supabase.com) で無料の Postgres を作る。
2. 接続文字列をコピーする。Neon は **pooled** の `postgresql://...` でよい。
3. このコードを GitHub の [kkgkkei/aniclub](https://github.com/kkgkkei/aniclub) に置く。
4. [Vercel](https://vercel.com) に GitHub アカウントでログインする。
5. **Add New → Project** で、GitHub リポジトリ **kkgkkei/aniclub** を Import する。Framework は Next.js のまま。
6. Environment Variables に下の変数を貼る。
7. **Deploy** を押す。

ビルドは `vercel.json` の `npm run build` です。その中で Drizzle の SQL（`drizzle/*.sql`）を適用し、実在イベントを投入（既存の行は上書きせず、管理画面での編集も消さない）してから Next.js をビルドします。追加のコマンドは不要です。

SQLite ファイルは Vercel 上では残りません。`DATABASE_URL` がないとビルドが失敗します。

GitHub Pages の見本（https://kkgkkei.github.io/aniclub/）は `npm run build:pages` の `out/` です。参加表明はその端末だけに残り、管理画面は含まれません。本番は上の Vercel 手順です。

### 環境変数

| 変数 | 必須 | 内容 |
| --- | --- | --- |
| `DATABASE_URL` | Vercel では必須 | Neon / Supabase の Postgres 接続文字列。ローカルで空なら SQLite |
| `ADMIN_PASSWORD` | 必須 | `/admin` のパスワード |
| `ADMIN_SESSION_SECRET` | 必須 | 管理クッキーの署名。16文字以上のランダム文字列 |
| `NEXT_PUBLIC_SITE_URL` | 必須 | 公開URL。例: `https://あなたのアプリ.vercel.app` |
| `AMAZON_ASSOCIATE_TAG` | 任意 | AmazonアソシエイトのトラッキングID。あると商品リンクに `tag=` が付く。管理画面の値より優先 |

A8.net と もしもアフィリエイトのリンク HTML は、デプロイ後に `/admin` の「アフィリエイト」へ貼ります。環境変数にもコード変更にもしません。広告カードには常に「広告」「PR」が付きます。

## スタック

Next.js、Drizzle ORM、ローカルは libSQL（SQLite ファイル）、本番は Postgres（`postgres` ドライバ、`prepare: false` なので Neon の pooled 接続で動きます）。Node.js 22。

## イベントデータ

- 元データは `src/lib/real-events.ts`（X の告知ポストから採録。`sourceUrl` に根拠ポスト）。
- シードは `SEED_VERSION` ごとに1回だけ、まだ無い ID のイベントを追加します。`/admin` で追加・編集・削除したものは、ビルドで消えたり上書きされたりしません。
- 新しいイベントを足すときは `real-events.ts` に追記し、`SEED_VERSION` を変えてください。
- `drizzle/0001_real_events.sql` は `source_url` 列を追加し、旧サンプル（`sample-*`）のイベント・参加表明・広告枠を削除します。

## Xでログイン（任意）

`X_CLIENT_ID` と `AUTH_SECRET` が両方あるときだけ、ヘッダーに「Xでログイン」が出ます（OAuth 2.0 + PKCE、scope: `users.read tweet.read`。外部の認証ライブラリは使っていません）。

- X Developer Portal で Web App（Confidential client）を作り、Callback URL に `<サイトURL>/api/auth/callback/twitter` を登録します。
- 環境変数: `X_CLIENT_ID` / `X_CLIENT_SECRET` / `AUTH_SECRET`（`openssl rand -base64 32` など32文字以上）。
- ログイン中の参加表明は、Xの表示名・@ID・アイコンをセッションから保存します（入力不要）。ログインしない場合は従来どおりニックネーム＋任意のX IDで参加でき、入力内容は端末に記憶されます。
- 参加者アイコン: ログインユーザーはXのプロフィール画像、X IDを入れたゲストは unavatar.io、IDなしは頭文字の丸。
- GitHub Pages のプレビュー版ではログインは使えません（ボタンは非表示）。

## 毎日の更新（ingest）

`npm run ingest -- events.json [--dry-run]` で、JSON のイベントを DB に直接 upsert します（再デプロイ不要・冪等）。形式と地域ルールは [docs/ingest.md](docs/ingest.md)。
