/**
 * Venue recovery and normalization.
 *
 * A venue is only returned when its name is actually written somewhere we read
 * (post text, note_tweet full text, thread, quoted post, flyer text, the
 * organizer's profile, twipla). Nothing here guesses a venue.
 */

export type VenueHit = { venue: string; area: string; evidence: string; rule: string };

/** Venue X accounts seen in real posts. The mention itself is the evidence. */
export const VENUE_ACCOUNTS: Record<string, { venue: string; area: string }> = {
  tsukiyume_info: { venue: "月あかり夢てらす", area: "川崎" },
  blue_belton: { venue: "BLUE BELTON", area: "松山" },
  barguild_info: { venue: "バーギルド", area: "大阪" },
  relation_event: { venue: "RELATION", area: "" },
  beck_akiba: { venue: "BECK AKIBA", area: "秋葉原" },
  milulari: { venue: "なんばMILULARI Legacy", area: "なんば" },
  clubvijon: { venue: "club vijon", area: "北堀江" },
  nagomix: { venue: "nagomix渋谷", area: "渋谷" },
};

type Known = { venue: string; area: string; aliases: string[] };

/** Known venues, built from venues recorded for real events. */
const KNOWN: Known[] = [
  { venue: "秋葉原雷神", area: "秋葉原", aliases: ["アニソン DJ-club 雷神", "アニソンDJ-club雷神", "アニソンDJカフェバー 雷神", "アニソンDJカフェバー雷神", "アニソンDJバー 雷神", "秋葉原 雷神", "秋葉原雷神", "雷神"] },
  { venue: "月あかり夢てらす", area: "川崎", aliases: ["月あかり夢てらす"] },
  { venue: "なんばMILULARI Legacy", area: "なんば", aliases: ["MILULARI Legacy", "milulari Legacy", "MILULARI"] },
  { venue: "シアターギルド代官山", area: "代官山", aliases: ["シアターギルド代官山"] },
  { venue: "nagomix渋谷", area: "渋谷", aliases: ["nagomix"] },
  { venue: "RELATION", area: "", aliases: ["RELATION", "リレーション"] },
  { venue: "BECK AKIBA", area: "秋葉原", aliases: ["BECK AKIBA"] },
  { venue: "BAR LOCOTONTE", area: "", aliases: ["LOCOTONTE"] },
  { venue: "bar necco", area: "", aliases: ["bar necco"] },
  { venue: "カントリーズカフェ3F", area: "", aliases: ["カントリーズカフェ"] },
  { venue: "立川 Gluck Zwei", area: "立川", aliases: ["Gluck Zwei"] },
  { venue: "KOFU SPACE 101", area: "甲府", aliases: ["SPACE 101"] },
  { venue: "BLUE BELTON", area: "松山", aliases: ["BLUE BELTON"] },
  { venue: "なんば紅鶴", area: "なんば", aliases: ["なんば紅鶴"] },
  { venue: "IV AKIHABARA", area: "秋葉原", aliases: ["IV AKIHABARA"] },
  { venue: "渋谷Z MARUYAMA", area: "渋谷", aliases: ["Z MARUYAMA"] },
  { venue: "バーギルド", area: "大阪", aliases: ["バーギルド"] },
  { venue: "アルテリーベ", area: "", aliases: ["アルテリーベ"] },
  { venue: "CLUB CITTA'", area: "川崎", aliases: ["CLUB CITTA"] },
  { venue: "渋谷R LOUNGE", area: "渋谷", aliases: ["R-LOUNGE", "R LOUNGE", "RLOUNGE"] },
  { venue: "inf西荻窪", area: "西荻窪", aliases: ["inf西荻窪"] },
  { venue: "club vijon", area: "北堀江", aliases: ["club vijon"] },
  { venue: "御徒町KKP", area: "御徒町", aliases: ["御徒町KKP"] },
  { venue: "信長ゆめ広場", area: "岐阜", aliases: ["信長ゆめ広場"] },
  { venue: "オリオンスクエア", area: "宇都宮", aliases: ["オリオンスクエア"] },
  { venue: "FAI AOYAMA", area: "青山", aliases: ["FAI AOYAMA"] },
  { venue: "MAHARAJA ANNEX", area: "六本木", aliases: ["MAHARAJA ANNEX"] },
  { venue: "秋葉原MOGRA", area: "秋葉原", aliases: ["MOGRA"] },
  { venue: "沼袋section9", area: "沼袋", aliases: ["section9", "section 9"] },
  { venue: "Ortho DANCE STUDIO", area: "京都", aliases: ["Ortho DANCE STUDIO"] },
  { venue: "OINGO BOINGO", area: "浦添", aliases: ["OINGO BOINGO"] },
  { venue: "新宿ボカブキ", area: "新宿", aliases: ["新宿ボカブキ"] },
  { venue: "岩国ロックカントリー", area: "岩国", aliases: ["岩国ロックカントリー"] },
  { venue: "Music BARあみゅ〜ず", area: "", aliases: ["あみゅ〜ず", "あみゅーず"] },
  { venue: "福岡セレクタ", area: "福岡", aliases: ["福岡セレクタ"] },
  { venue: "新宿azito", area: "新宿", aliases: ["新宿azito"] },
  { venue: "MIYASHITA PARK", area: "渋谷", aliases: ["MIYASHITA PARK"] },
];

const ALIASES = KNOWN.flatMap((k) => k.aliases.map((alias) => ({ alias, venue: k.venue, area: k.area }))).sort(
  (a, b) => b.alias.length - a.alias.length,
);

const norm = (s: string) => s.normalize("NFKC");

function aliasIndex(hay: string, alias: string): number {
  const h = norm(hay).toLowerCase();
  const a = norm(alias).toLowerCase();
  const latin = /[a-z0-9]/;
  let from = 0;
  while (from <= h.length) {
    const i = h.indexOf(a, from);
    if (i < 0) return -1;
    const before = h[i - 1] ?? "";
    const after = h[i + a.length] ?? "";
    if (!(latin.test(a[0]) && latin.test(before)) && !(latin.test(a[a.length - 1]) && latin.test(after))) return i;
    from = i + 1;
  }
  return -1;
}

/** Known venue written inside a string, if any. */
export function knownVenueIn(text: string): { venue: string; area: string; alias: string } | null {
  for (const a of ALIASES) if (aliasIndex(text, a.alias) >= 0) return { venue: a.venue, area: a.area, alias: a.alias };
  return null;
}

/**
 * Clean a venue that is already filled: drop a leading "or", unify spacing of
 * known names. Floor numbers and addresses that were stated are kept.
 */
export function normalizeVenue(venue: string): string {
  const v = venue.replace(/\s+/g, " ").trim().replace(/^(?:or|OR|又は)\s+/, "");
  return v
    .replace(/渋谷\s*Z\s*MARUYAMA/i, "渋谷Z MARUYAMA")
    .replace(/R-LOUNGE/i, "R LOUNGE")
    .replace(/section\s*9/i, "section9");
}

const VAGUE = /^(?:未定|調整中|後日|tba|tbd|非公開|秘密|都内|関東|関西|東京|大阪|詳細は後日|coming soon|[-–—?？]+)$/i;
export function isUnknownVenue(venue: string): boolean {
  const v = normalizeVenue(venue);
  return !v || VAGUE.test(norm(v));
}

const RAIJIN_CONTEXT = /雷神|会場|場所|📍|🏠|📌|🗺|⛺|at |@/;
const LABEL_EMOJI = /(?:📍|🏠|🎪|📌|🗺)\s*[:：]?\s*/;
const LABEL = /(?:会場|場所|開催場所|開催地|開催店舗|於|PLACE|Place|place|VENUE|Venue)(?:\s*[:：は→]\s*|\s+)/;
const AT = /(?:^|[\s　(（【\[\]】|｜/／・▰])(?:at|AT|At)\s+/;

function cleanCandidate(raw: string): string {
  return norm(raw)
    .replace(/\s*https?:\/\/\S+.*$/, "")
    .replace(/^[\s:：▶︎►>＞\-–—・*＊「『【\[]+/, "")
    .replace(/(?:にて|で開催|開催)\s*$/, "")
    .replace(/[\s」』】\]、,。!！]+$/, "")
    .trim();
}

function plausible(candidate: string): boolean {
  if (candidate.length < 2 || candidate.length > 60) return false;
  if (/^(?:\d|[月火水木金土日]|OPEN|START|入場|料金|チケット)/i.test(candidate)) return false;
  if (VAGUE.test(candidate)) return false;
  if (/未定|後日|調整中|発表|お楽しみ|TBA|TBD|coming/i.test(candidate)) return false;
  return /[\p{L}]/u.test(candidate);
}

export type VenueSource = { label: string; text: string };

/** Recover a venue from the given texts. Returns null when no text names a venue. */
export function findVenue(sources: VenueSource[]): VenueHit | null {
  const usable = sources.filter((s) => s.text && s.text.trim());
  // 1. Venue account mentions, e.g. 「場所：@blue_belton」 or 「📍@barguild_info」.
  for (const s of usable) {
    const re = /[@＠]([A-Za-z0-9_]{1,15})/g;
    let m: RegExpExecArray | null;
    while ((m = re.exec(s.text))) {
      const hit = VENUE_ACCOUNTS[m[1].toLowerCase()];
      if (hit) return { venue: hit.venue, area: hit.area, evidence: s.label + ": " + m[0], rule: "venue-account" };
    }
  }
  // 2. Known venue names written verbatim. The written wording is kept.
  for (const s of usable) {
    const k = knownVenueIn(s.text);
    if (!k) continue;
    const lines = s.text.split("\n");
    const lineIndex = lines.findIndex((l) => aliasIndex(l, k.alias) >= 0);
    const line = lines[lineIndex] ?? "";
    if (k.alias === "雷神" && !RAIJIN_CONTEXT.test(line)) continue;
    let idx = aliasIndex(line, k.alias);
    // Include a leading area word written before the name (「秋葉原 雷神」).
    // A hashtag of the venue name is fine unless the line is not about the place.
    const pre = norm(line.slice(0, idx));
    if (pre.endsWith("#") && !RAIJIN_CONTEXT.test(line.replace(/#/g, ""))) continue;
    const lead = line.slice(0, idx).match(/(秋葉原|渋谷|新宿)\s*$/);
    if (lead) idx -= lead[0].length;
    let written = line.slice(idx);
    const stop = written.search(/\s(?:https?:|DOOR|Door|OPEN|Open|\d{1,2}[:：]\d{2})/);
    if (stop > 0) written = written.slice(0, stop);
    written = written.replace(/[／/].*$/, "").replace(/(?:にて|で開催|で)\s*$/, "");
    written = written.replace(/様/g, "").replace(/[\s、,。!！]+$/, "").trim();
    written = written.replace(/^(?:or|OR)\s+/, "");
    let venue = normalizeVenue(written.length <= 60 ? written : line.slice(idx, idx + k.alias.length));
    if (norm(venue) === "リレーション") venue = "RELATION";
    return { venue, area: k.area, evidence: s.label + ": " + line.trim().slice(0, 80), rule: "known-venue" };
  }
  // 3. Labelled venue lines: 会場/場所/PLACE/📍/🏠, 「at X」, 「Xにて」.
  for (const s of usable) {
    for (const line of norm(s.text).split("\n")) {
      const cands: string[] = [];
      const all = norm(s.text).split("\n");
      const lm = LABEL.exec(line) ?? LABEL_EMOJI.exec(line);
      if (lm) {
        const rest = line.slice(lm.index + lm[0].length).trim();
        if (rest) cands.push(rest);
        else {
          const next = all.slice(all.indexOf(line) + 1).find((l) => l.trim());
          if (next) cands.push(next);
        }
      }
      const am = AT.exec(line);
      if (am && !lm) cands.push(line.slice(am.index + am[0].length));
      const nm = line.match(/(.{2,40}?)にて/);
      if (nm) cands.push(nm[1].replace(/^.*[\s　]/, ""));
      for (const c of cands) {
        const cand = cleanCandidate(c);
        if (plausible(cand) && !/^[@＠]/.test(cand)) {
          return { venue: cand, area: "", evidence: s.label + ": " + line.trim().slice(0, 80), rule: "label" };
        }
      }
    }
  }
  return null;
}
