import type { AffiliateItem, EventRecord } from "./types";

type SuggestInput = Pick<EventRecord, "id" | "tags" | "title" | "description">;

/** Amazon search links for the event's genre. No product IDs or prices are invented. */
export function suggestedAffiliateItems(event: SuggestInput): AffiliateItem[] {
  const text = [event.title, event.description, ...(event.tags ?? [])].join(" ");
  const searches: [string, string][] = [];
  if (/ボカロ|VOCALOID|ボーカロイド|初音ミク|ボカクラ/i.test(text)) searches.push(["ボカロ CD・グッズをAmazonで探す", "ボーカロイド CD"]);
  if (/VTuber|Vtuber|Vチューバー|ホロライブ|hololive|にじさんじ/i.test(text)) searches.push(["VTuber グッズをAmazonで探す", "VTuber グッズ"]);
  if (/ゲーム|ゲーソン|東方/.test(text)) searches.push(["ゲーム音楽 CDをAmazonで探す", "ゲーム サントラ"]);
  if (!searches.length || /アニソン|アニメ|アニクラ/.test(text)) searches.unshift(["アニソン CDをAmazonで探す", "アニソン CD"]);
  return searches.slice(0, 3).map(([title, q], index) => ({
    id: "suggest-" + event.id + "-" + index,
    eventId: event.id,
    title,
    url: "https://www.amazon.co.jp/s?k=" + encodeURIComponent(q),
    imageUrl: "",
    merchant: "amazon",
    priceLabel: "",
    sortOrder: index,
  }));
}

/** Items set in /admin win; otherwise show the genre suggestions. */
export function withSuggestedItems(items: AffiliateItem[], event: SuggestInput): AffiliateItem[] {
  return items.length ? items : suggestedAffiliateItems(event);
}
