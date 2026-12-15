import Link from "next/link";

export default function NotFound() {
  return (
    <main id="main" className="mx-auto max-w-lg px-4 py-20 text-center">
      <p className="font-display text-4xl">見つかりません</p>
      <p className="mt-3 text-sm text-[#d5d0e0]">そのイベントは削除されたか、アドレスが違います。</p>
      <Link href="/" className="btn btn-solid mt-6">
        スケジュールへ
      </Link>
    </main>
  );
}
