import type { Metadata, Viewport } from "next";
import { JetBrains_Mono } from "next/font/google";
import Link from "next/link";
import "./globals.css";
import { HeaderAuth } from "@/components/auth-badge";
import { MyBadge } from "@/components/my-badge";
import { RsvpProvider } from "@/components/rsvp-provider";
import { isPreviewBuild, withBase } from "@/lib/paths";

const site = process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000";

// Latin / numerals. Japanese glyphs come from M PLUS 1 Code and Zen Kaku Gothic New (see <head>).
const mono = JetBrains_Mono({
  subsets: ["latin"],
  weight: ["400", "500", "700"],
  display: "swap",
  variable: "--font-jetbrains",
});

export const metadata: Metadata = {
  metadataBase: new URL(site),
  applicationName: "animeclubch_",
  title: {
    default: "animeclubch_",
    template: "%s｜animeclubch_",
  },
  description:
    "アニソン・ボカロ・VTuber系クラブイベントのスケジュール animeclubch_。X の告知をもとに、実在のイベントだけを日付順に掲載しています。",
  openGraph: {
    title: "animeclubch_",
    siteName: "animeclubch_",
    description: "アニソン・ボカロ・VTuber系クラブイベントのスケジュール。X の告知をもとに掲載。",
    locale: "ja_JP",
    type: "website",
    images: [{ url: "/og.png?v=2", width: 1200, height: 630, alt: "animeclubch_" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "animeclubch_",
    description: "アニソン・ボカロ・VTuber系クラブイベントのスケジュール。",
    images: ["/og.png?v=2"],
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
    <html lang="ja" className={mono.variable}>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        {/* Japanese families are loaded in full here. next/font subsets them to latin. */}
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link
          href="https://fonts.googleapis.com/css2?family=M+PLUS+1+Code:wght@400;500;700&family=Zen+Kaku+Gothic+New:wght@400;500;700;900&display=swap"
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
              <Link href="/" className="flex items-baseline gap-2" aria-label="animeclubch_ トップへ">
                <span className="font-display text-[1.45rem] font-bold leading-none tracking-tight">
                  animeclub<span className="text-[#6ff6ea]">ch</span>
                  <span className="caret ml-0.5 text-[#ff4d88]" aria-hidden>
                    _
                  </span>
                </span>
                <span className="font-num hidden text-[10px] tracking-[0.18em] text-[#b8fff8] sm:inline">
                  {"// anison club schedule"}
                </span>
              </Link>
              <div className="flex items-center gap-2">
                <MyBadge />
                <HeaderAuth />
              </div>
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
              animeclubch_ のイベント情報は X の告知ポストをもとに掲載しています。内容は変わることがあるため、各イベントページの「出典」と主催者の告知をご確認ください。
            </p>
            <p className="flex flex-wrap gap-x-4 gap-y-2">
              <Link className="underline decoration-white/30 underline-offset-4" href="/submit">
                イベント追加依頼
              </Link>
              <Link className="underline decoration-white/30 underline-offset-4" href="/my">
                MY LIST（JOIN/CHECK）
              </Link>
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
