# アニクラ暦

東京のアニソン・ボカロ系クラブイベント向けカレンダーです。スマホで開き、フライヤーを見て、ログインなしで「行く」「気になる」を付けられます。

【サンプル】のイベントと商品は実在しません。

## ローカル

```bash
cp .env.example .env.local
```

`.env.local` の `ADMIN_PASSWORD` と `ADMIN_SESSION_SECRET` を自分の値に変えてから:

```bash
npm install
npm run dev
```

`DATABASE_URL` が空なら `data/anikura.db`（SQLite）を使います。初回起動時にテーブル作成とサンプル投入を行います。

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

ビルドは `vercel.json` の `npm run build` です。その中で Drizzle の SQL（`drizzle/0000_init.sql`）を適用し、サンプルを投入してから Next.js をビルドします。追加のコマンドは不要です。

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
