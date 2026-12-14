"use client";

import { useEffect, useRef } from "react";
import { withAmazonTag } from "@/lib/amazon";
import { posterPalette } from "@/lib/format";
import { withBase } from "@/lib/paths";
import type { AffiliateItem, Settings } from "@/lib/types";

export function AdMark() {
  return (
    <div className="ad-bar">
      <span>広告</span>
      <span>PR</span>
    </div>
  );
}

export function AffiliateCards({ items, amazonTag }: { items: AffiliateItem[]; amazonTag: string }) {
  if (!items.length) return null;
  return (
    <section aria-label="関連商品（広告）" className="mt-8">
      <h2 className="font-display text-2xl">関連するもの</h2>
      <div className="mt-3 grid gap-3">
        {items.map((item) => {
          const href = item.merchant === "amazon" ? withAmazonTag(item.url, amazonTag) : item.url;
          const [glow, base, accent] = posterPalette(item.title);
          return (
            <a
              key={item.id}
              href={href}
              target="_blank"
              rel="sponsored nofollow noopener noreferrer"
              className="overflow-hidden rounded-[24px] border border-white/10 bg-[#14121c]"
            >
              <AdMark />
              <div className="grid grid-cols-[112px_1fr] gap-3 p-3">
                {item.imageUrl ? (
                  <img src={withBase(item.imageUrl)} alt="" className="h-28 w-full rounded-2xl object-cover" />
                ) : (
                  <div
                    className="h-28 rounded-2xl"
                    style={{
                      background: `radial-gradient(circle at 30% 20%, ${glow}, transparent 55%), linear-gradient(160deg, ${base}, ${accent})`,
                    }}
                  />
                )}
                <div className="min-w-0 py-1">
                  <p className="text-xs font-bold tracking-wider text-[#1a1400] bg-[#ffe14a] inline-block rounded px-1.5 py-0.5">
                    広告 PR
                  </p>
                  <p className="mt-2 font-bold leading-snug">{item.title}</p>
                  {item.priceLabel ? <p className="mt-1 font-num text-sm text-[#d5d0e0]">{item.priceLabel}</p> : null}
                  {item.title.includes("サンプル") ? (
                    <p className="mt-1 text-xs text-[#d5d0e0]">実在しない見本です</p>
                  ) : null}
                </div>
              </div>
            </a>
          );
        })}
      </div>
    </section>
  );
}

export function PromoBanner({ settings }: { settings: Settings }) {
  if (!settings.bannerTitle) return null;
  return (
    <aside className="mx-auto mt-10 max-w-5xl px-4" aria-label="広告">
      <a
        href={settings.bannerUrl || "#"}
        className="block overflow-hidden rounded-[28px] border border-white/10 bg-[#14121c]"
        target="_blank"
        rel="sponsored nofollow noopener noreferrer"
      >
        <AdMark />
        <div className="grid gap-0 sm:grid-cols-[1.4fr_1fr]">
          {settings.bannerImage ? (
            <img src={withBase(settings.bannerImage)} alt="" className="h-44 w-full object-cover sm:h-full" />
          ) : (
            <div className="h-36 bg-[#211e2b]" />
          )}
          <div className="p-4">
            <p className="inline-block rounded bg-[#ffe14a] px-1.5 py-0.5 text-xs font-bold text-[#1a1400]">広告 PR</p>
            <p className="font-display mt-2 text-2xl leading-snug">{settings.bannerTitle}</p>
            {settings.bannerBody ? <p className="mt-2 text-sm text-[#d5d0e0]">{settings.bannerBody}</p> : null}
          </div>
        </div>
      </a>
    </aside>
  );
}

export function HtmlAds({ settings }: { settings: Settings }) {
  const blocks = [
    settings.a8Html ? { id: "a8", html: settings.a8Html, name: "A8.net" } : null,
    settings.moshimoHtml ? { id: "moshimo", html: settings.moshimoHtml, name: "もしもアフィリエイト" } : null,
  ].filter((block): block is { id: string; html: string; name: string } => Boolean(block));
  if (!blocks.length) return null;
  return (
    <div className="mx-auto mt-6 max-w-5xl space-y-4 px-4">
      {blocks.map((block) => (
        <aside key={block.id} className="overflow-hidden rounded-[24px] border border-white/10" aria-label={`${block.name}の広告`}>
          <AdMark />
          <HtmlSlot html={block.html} />
        </aside>
      ))}
    </div>
  );
}

function HtmlSlot({ html }: { html: string }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const root = ref.current;
    if (!root) return;
    root.innerHTML = html;
    for (const old of root.querySelectorAll("script")) {
      const script = document.createElement("script");
      for (const attr of old.attributes) script.setAttribute(attr.name, attr.value);
      script.text = old.text;
      old.replaceWith(script);
    }
  }, [html]);
  return <div ref={ref} className="bg-[#14121c] p-3 text-sm" />;
}
