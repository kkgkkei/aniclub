import type { Metadata, Viewport } from "next";
import Link from "next/link";
import "./globals.css";
import { RsvpProvider } from "@/components/rsvp-provider";
import { isPreviewBuild, withBase } from "@/lib/paths";

const site = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

export const metadata: Metadata = {
  metadataBase: new URL(site),
  title: {
    default: "アニクラ暦",
    template: "%s｜アニクラ暦",
  },
  description:
    "東京のアニソン・ボカロ・VTuber系クラブイベントのカレンダー。sohganizer が共有する、スマホ向けのアニクラ日程。",
  openGraph: {
    title: "アニクラ暦",
    description: "東京のアニソン・ボカロのクラブイベント。",
    locale: "ja_JP",
    type: "website",
  },
};

export const viewport: Viewport = {
  themeColor: "#0c0b10",
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="ja">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        {/* Japanese families are loaded in full here. next/font subsets them to latin. */}
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          href="https://fonts.googleapis.com/css2?family=M+PLUS+1:wght@400;500;700&family=Outfit:wght@500;700&family=Shippori+Mincho:wght@500;700&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="antialiased">
        <a href="#main" className="skip-link">
          本文へ
        </a>
        <RsvpProvider>
          <header className="sticky top-0 z-40 border-b border-white/10 bg-[#0c0b10]/80 backdrop-blur-xl">
            <div className="mx-auto flex h-[60px] max-w-5xl items-center justify-between px-4">
              <Link href="/" className="flex items-baseline gap-2">
                <span className="font-display text-[1.65rem] leading-none tracking-wide">アニクラ暦</span>
                <span className="hidden text-[10px] tracking-[0.22em] text-[#b8fff8] sm:inline">
                  ANISON CLUB
                </span>
              </Link>
              <a
                href="https://x.com/shgnzr"
                className="inline-flex h-11 items-center rounded-full border border-white/15 px-3 text-sm"
              >
                @shgnzr
              </a>
            </div>
          </header>
          {isPreviewBuild() ? (
            <p className="border-b border-[#ffe14a]/30 bg-[#ffe14a]/10 px-4 py-2 text-center text-sm text-[#ffe9a0]">
              プレビュー版：参加表明はこの端末にだけ保存されます
            </p>
          ) : null}
          {children}
          <footer className="mx-auto max-w-5xl space-y-3 px-4 py-10 text-sm leading-relaxed text-[#d5d0e0]">
            <p>
              広告表記：このサイトにはアフィリエイト広告（Amazonアソシエイト、A8.net、もしもアフィリエイト等）が含まれる場合があります。広告には「広告」「PR」と表示しています。
            </p>
            <p>
              【サンプル】のイベントと商品は実在しません。運営：
              <a className="underline decoration-white/30 underline-offset-4" href="https://x.com/shgnzr">
                sohganizer（@shgnzr）
              </a>
            </p>
            <p className="flex flex-wrap gap-x-4 gap-y-2">
              <a className="underline decoration-white/30 underline-offset-4" href={withBase("/calendar.ics")}>
                カレンダーを購読（.ics）
              </a>
              {isPreviewBuild() ? null : (
                <a className="underline decoration-white/30 underline-offset-4" href="/admin">
                  管理
                </a>
              )}
            </p>
          </footer>
        </RsvpProvider>
      </body>
    </html>
  );
}
