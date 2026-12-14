"use client";

export default function ErrorPage({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <main id="main" className="mx-auto max-w-lg px-4 py-20 text-center">
      <p className="font-display text-4xl">読み込めませんでした</p>
      <p className="mt-3 text-sm text-[#d5d0e0]">
        データベースの接続を確認してください。Vercel では DATABASE_URL に Postgres が必要です。
      </p>
      <button type="button" className="btn btn-solid mt-6" onClick={() => reset()}>
        もう一度
      </button>
    </main>
  );
}
