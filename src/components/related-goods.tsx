import { withAmazonTag } from "@/lib/amazon";

type Category = {
  id: string;
  title: string;
  note: string;
  query: string;
  glow: string;
  icon: "vtuber" | "cd" | "goods" | "bluray" | "miku" | "penlight" | "dj";
};

// Category tiles only: no product names, prices or ASINs. Links are Amazon searches.
const CATEGORIES: Category[] = [
  { id: "vtuber", title: "VTuberグッズ", note: "アクリルスタンド・ぬいぐるみなど", query: "VTuber グッズ", glow: "#9b7bff", icon: "vtuber" },
  { id: "anison-cd", title: "アニソンCD", note: "アニメ主題歌・サントラ", query: "アニソン CD", glow: "#ff4d88", icon: "cd" },
  { id: "anime-goods", title: "アニメグッズ", note: "フィギュア・雑貨など", query: "アニメ グッズ", glow: "#ffb25b", icon: "goods" },
  { id: "bluray", title: "アニメBlu-ray", note: "Blu-ray・DVD", query: "アニメ Blu-ray", glow: "#7aa2ff", icon: "bluray" },
  { id: "vocaloid-cd", title: "ボカロCD", note: "ボーカロイド楽曲", query: "ボーカロイド CD", glow: "#6ff6ea", icon: "cd" },
  { id: "miku", title: "初音ミク グッズ", note: "フィギュア・雑貨など", query: "初音ミク グッズ", glow: "#39c5bb", icon: "miku" },
  { id: "penlight", title: "ペンライト", note: "ライブ・イベント用", query: "ペンライト コンサート", glow: "#ffe14a", icon: "penlight" },
  { id: "dj", title: "DJ機材", note: "DJコントローラー・ヘッドホン", query: "DJコントローラー", glow: "#ff7eb6", icon: "dj" },
];

function Icon({ kind }: { kind: Category["icon"] }) {
  const common = { fill: "none", stroke: "currentColor", strokeWidth: 1.8, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
  return (
    <svg viewBox="0 0 48 48" width="44" height="44" aria-hidden className="drop-shadow-[0_0_10px_currentColor]">
      {kind === "cd" || kind === "bluray" ? (
        <g {...common}>
          <circle cx="24" cy="24" r="17" />
          <circle cx="24" cy="24" r="5" />
          <path d="M24 7a17 17 0 0 1 14 8" opacity="0.6" />
          {kind === "bluray" ? <path d="M14 36 34 12" opacity="0.5" /> : null}
        </g>
      ) : null}
      {kind === "vtuber" ? (
        <g {...common}>
          <rect x="8" y="12" width="32" height="22" rx="3" />
          <path d="M18 40h12M24 34v6" />
          <path d="m21 18 9 5-9 5z" />
        </g>
      ) : null}
      {kind === "goods" ? (
        <g {...common}>
          <path d="M24 6 40 15v18L24 42 8 33V15z" />
          <path d="M8 15l16 9 16-9M24 24v18" />
        </g>
      ) : null}
      {kind === "miku" ? (
        <g {...common}>
          <path d="M9 38c2-16 6-26 15-26s13 10 15 26" />
          <path d="M15 20c-5 2-7 8-6 16M33 20c5 2 7 8 6 16" />
          <circle cx="24" cy="24" r="3" />
        </g>
      ) : null}
      {kind === "penlight" ? (
        <g {...common}>
          <path d="M20 42V22h8v20z" />
          <rect x="18" y="5" width="12" height="17" rx="6" />
          <path d="M12 9 9 6M36 9l3-3M24 2V0" opacity="0.7" />
        </g>
      ) : null}
      {kind === "dj" ? (
        <g {...common}>
          <path d="M10 28v-4a14 14 0 0 1 28 0v4" />
          <rect x="6" y="26" width="8" height="14" rx="3" />
          <rect x="34" y="26" width="8" height="14" rx="3" />
        </g>
      ) : null}
    </svg>
  );
}

/** Horizontal "related goods" ad strip, same idea as the rental site's sponsored strip. */
export function RelatedGoods({ amazonTag }: { amazonTag: string }) {
  return (
    <section aria-label="関連グッズ（広告）" className="col-span-full my-1 rounded-[22px] border border-white/10 bg-[#14121c]/80 p-3">
      <div className="flex items-baseline justify-between gap-3 px-1">
        <h3 className="font-display text-lg leading-none">
          関連グッズ
          <span className="font-num ml-2 text-[10px] tracking-[0.18em] text-[#d5d0e0]">RELATED GOODS</span>
        </h3>
        <span className="rounded bg-[#ffe14a] px-1.5 py-0.5 text-[10px] font-bold text-[#1a1400]">広告 PR</span>
      </div>
      <ul className="mt-3 flex snap-x gap-2.5 overflow-x-auto pb-1 [scrollbar-width:thin]" aria-label="関連グッズ（横にスクロール）">
        {CATEGORIES.map((cat) => (
          <li key={cat.id} className="w-[8.2rem] shrink-0 snap-start">
            <a
              href={withAmazonTag("https://www.amazon.co.jp/s?k=" + encodeURIComponent(cat.query), amazonTag)}
              target="_blank"
              rel="sponsored nofollow noopener noreferrer"
              className="block overflow-hidden rounded-2xl border border-white/10 bg-[#0f0d16] transition-colors hover:border-white/30"
            >
              <span
                className="relative flex aspect-square items-center justify-center"
                style={{ color: cat.glow, background: "radial-gradient(70% 70% at 50% 40%, " + cat.glow + "33, transparent 70%), #12101a" }}
              >
                <Icon kind={cat.icon} />
                <span className="absolute left-1.5 top-1.5 rounded bg-[#ffe14a] px-1 text-[9px] font-bold leading-4 text-[#1a1400]">PR</span>
              </span>
              <span className="block px-2 pb-2 pt-1.5">
                <span className="block truncate text-[12px] font-bold text-[#f7f4ef]">{cat.title}</span>
                <span className="block truncate text-[10px] text-[#d5d0e0]">{cat.note}</span>
                <span className="font-num mt-0.5 block text-[10px] text-[#6ff6ea]">Amazonで探す →</span>
              </span>
            </a>
          </li>
        ))}
      </ul>
    </section>
  );
}
