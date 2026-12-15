import { withAmazonTag } from "@/lib/amazon";
import goods from "@/lib/related-goods.json";
import { RotatingList } from "@/components/rotating-list";

type Category = {
  id: string;
  title: string;
  note: string;
  query: string;
  glow: string;
};

// Fallback category tiles: Amazon searches only.
const CATEGORIES: Category[] = [
  { id: "vtuber", title: "VTuberグッズ", note: "アクスタ・ぬいなど", query: "VTuber グッズ", glow: "#9b7bff" },
  { id: "anison-cd", title: "アニソンCD", note: "主題歌・サントラ", query: "アニソン CD", glow: "#ff4d88" },
  { id: "anime-goods", title: "アニメグッズ", note: "フィギュア・雑貨", query: "アニメ グッズ", glow: "#ffb25b" },
  { id: "bluray", title: "アニメBlu-ray", note: "Blu-ray・DVD", query: "アニメ Blu-ray", glow: "#7aa2ff" },
  { id: "vocaloid-cd", title: "ボカロCD", note: "ボーカロイド楽曲", query: "ボーカロイド CD", glow: "#6ff6ea" },
  { id: "miku", title: "初音ミク グッズ", note: "フィギュア・雑貨", query: "初音ミク グッズ", glow: "#39c5bb" },
  { id: "penlight", title: "ペンライト", note: "ライブ・イベント用", query: "ペンライト コンサート", glow: "#ffe14a" },
  { id: "dj", title: "DJ機材", note: "コントローラー・ヘッドホン", query: "DJコントローラー", glow: "#ff7eb6" },
];

type GoodsItem = { title: string; artist: string; label?: string; releaseDate?: string; image: string; url: string };
type GoodsSection = { id: string; title: string; note: string; items: GoodsItem[] };

const SECTIONS = goods.sections as GoodsSection[];

function md(date?: string) {
  if (!date) return "";
  const [, m, d] = date.split("-");
  return Number(m) + "/" + Number(d);
}

function ProductRow({ section, amazonTag, compact }: { section: GoodsSection; amazonTag: string; compact?: boolean }) {
  const today = goods.checkedAt;
  return (
    <RotatingList
      className="flex snap-x gap-2 overflow-x-auto pb-1 [scrollbar-width:thin]"
      label={section.title + "（横にスクロール）"}
    >
      {section.items.map((item) => (
        <li key={section.id + item.title + item.artist} className={(compact ? "w-[6.4rem]" : "w-[7.4rem]") + " shrink-0 snap-start"}>
          <a
            href={withAmazonTag(item.url, amazonTag)}
            target="_blank"
            rel="sponsored nofollow noopener noreferrer"
            className="block overflow-hidden rounded-xl border border-white/10 bg-[#0f0d16] transition-colors hover:border-white/30"
          >
            <span className="relative block aspect-square bg-white/5">
              <img
                src={item.image}
                alt={item.title + " / " + item.artist}
                width={200}
                height={200}
                loading="lazy"
                decoding="async"
                referrerPolicy="no-referrer"
                className={"h-full w-full " + (section.id === "dj" ? "object-contain bg-white p-1" : "object-cover")}
              />
              <span className="absolute left-1 top-1 rounded bg-[#ffe14a] px-1 text-[9px] font-bold leading-4 text-[#1a1400]">PR</span>
              {item.releaseDate && item.releaseDate > today ? (
                <span className="absolute bottom-1 right-1 rounded bg-black/70 px-1 text-[9px] font-bold leading-4 text-[#6ff6ea]">
                  {md(item.releaseDate)} 配信
                </span>
              ) : null}
            </span>
            <span className="block px-1.5 pb-1.5 pt-1">
              <span className="block truncate text-[11px] font-bold leading-tight text-[#f7f4ef]">{item.title}</span>
              <span className="block truncate text-[10px] leading-tight text-[#d5d0e0]">{item.artist}</span>
              {item.label && !compact ? <span className="block truncate text-[9px] leading-tight text-[#9b95ad]">{item.label}</span> : null}
            </span>
          </a>
        </li>
      ))}
    </RotatingList>
  );
}

/** TOP "related goods" strip: product cards with jacket/package images, grouped by section. */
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
      <div className="mt-2 space-y-2.5">
        {SECTIONS.map((section) => (
          <div key={section.id}>
            <p className="mb-1 flex items-baseline gap-2 px-1">
              <span className="text-[13px] font-bold text-[#f7f4ef]">{section.title}</span>
              <span className="text-[10px] text-[#9b95ad]">{section.note}</span>
            </p>
            <ProductRow section={section} amazonTag={amazonTag} />
          </div>
        ))}
        <div>
          <p className="mb-1 px-1 text-[11px] font-bold text-[#d5d0e0]">カテゴリから探す</p>
          <ul className="flex snap-x gap-2 overflow-x-auto pb-1 [scrollbar-width:thin]" aria-label="カテゴリ（横にスクロール）">
            {CATEGORIES.map((cat) => (
              <li key={cat.id} className="shrink-0 snap-start">
                <a
                  href={withAmazonTag("https://www.amazon.co.jp/s?k=" + encodeURIComponent(cat.query), amazonTag)}
                  target="_blank"
                  rel="sponsored nofollow noopener noreferrer"
                  className="flex items-center gap-1.5 rounded-full border border-white/10 bg-[#0f0d16] px-2.5 py-1 text-[11px] text-[#f7f4ef] hover:border-white/30"
                  style={{ boxShadow: "inset 0 0 0 1px " + cat.glow + "22" }}
                >
                  <span className="rounded bg-[#ffe14a] px-1 text-[8px] font-bold leading-3 text-[#1a1400]">PR</span>
                  {cat.title}
                </a>
              </li>
            ))}
          </ul>
        </div>
      </div>
      <p className="mt-1 px-1 text-right text-[9px] text-[#9b95ad]">Amazon へのリンクは広告（アソシエイト）です ・ 確認日 {goods.checkedAt}</p>
    </section>
  );
}

/** Picks the section matching an event's tags/title, or null. */
export function goodsSectionForEvent(event: { title: string; tags: string[]; description?: string }): string | null {
  const text = [event.title, event.tags.join(" "), event.description ?? ""].join(" ").normalize("NFKC").toLowerCase();
  if (/ボカロ|vocaloid|ボーカロイド|ボカクラ|初音ミク/.test(text)) return "vocaloid";
  if (/vtuber|ぶいちゅーばー|ホロライブ|hololive|にじさんじ|v曲|v縛り|v系ではない/.test(text) || event.tags.some((t) => /^v(tuber)?$/i.test(t.normalize("NFKC")))) return "vtuber";
  if (/アニメ|アニソン|アニクラ/.test(text)) return "anime";
  return null;
}

/** Small version of one section for event pages. */
export function EventRelatedGoods({ sectionId, amazonTag }: { sectionId: string; amazonTag: string }) {
  const section = SECTIONS.find((s) => s.id === sectionId);
  if (!section) return null;
  return (
    <section aria-label={section.title + "（広告）"} className="mt-4 rounded-2xl border border-white/10 bg-[#14121c]/80 p-3">
      <div className="mb-1.5 flex items-baseline justify-between gap-2 px-1">
        <h2 className="text-[14px] font-bold text-[#f7f4ef]">
          {section.title}
          <span className="ml-2 text-[10px] font-normal text-[#9b95ad]">{section.note}</span>
        </h2>
        <span className="rounded bg-[#ffe14a] px-1.5 py-0.5 text-[10px] font-bold text-[#1a1400]">広告 PR</span>
      </div>
      <ProductRow section={section} amazonTag={amazonTag} compact />
    </section>
  );
}
