export const REGIONS = ["北海道", "東北", "関東", "東海", "関西", "中国・四国", "九州", "沖縄", "その他"] as const;
export type Region = (typeof REGIONS)[number];

// Matched against the venue and area exactly as the announcement stated them.
const RULES: [Region, string[]][] = [
  ["沖縄", ["沖縄", "浦添", "那覇"]],
  ["北海道", ["北海道", "札幌"]],
  ["東北", ["青森", "岩手", "宮城", "秋田", "山形", "福島", "仙台", "盛岡"]],
  ["九州", ["福岡", "佐賀", "長崎", "熊本", "大分", "宮崎", "鹿児島", "北九州"]],
  [
    "中国・四国",
    ["鳥取", "島根", "岡山", "広島", "山口", "徳島", "香川", "愛媛", "高知", "松山", "岩国", "高松"],
  ],
  ["東海", ["愛知", "岐阜", "三重", "静岡", "名古屋"]],
  [
    "関西",
    ["大阪", "京都", "兵庫", "奈良", "滋賀", "和歌山", "神戸", "なんば", "難波", "北堀江", "梅田", "心斎橋"],
  ],
  [
    "関東",
    [
      "東京", "神奈川", "埼玉", "千葉", "茨城", "栃木", "群馬", "山梨", "甲府",
      "渋谷", "秋葉原", "新宿", "六本木", "代官山", "青山", "御徒町", "沼袋", "池袋", "下北沢", "中野", "吉祥寺",
      "川崎", "横浜", "宇都宮", "CLUB CITTA",
    ],
  ],
];

/** Region of an event, or "" when no venue/city was stated. */
export function regionOf(venue: string, area: string): Region | "" {
  const text = (venue + " " + area).normalize("NFKC");
  if (!venue.trim() && !area.trim()) return "";
  for (const [region, words] of RULES) {
    if (words.some((word) => text.includes(word))) return region;
  }
  return "その他";
}

/** Explicit region wins; otherwise derived from the stated venue/city. */
export function eventRegion(event: { region?: string; venue: string; area: string }): Region | "" {
  if (event.region && isRegion(event.region)) return event.region;
  return regionOf(event.venue, event.area);
}

export function isRegion(value: string): value is Region {
  return (REGIONS as readonly string[]).includes(value);
}
