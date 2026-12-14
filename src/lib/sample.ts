import type { AffiliateDraft } from "./types";

export type SampleEvent = {
  id: string;
  title: string;
  description: string;
  date: string;
  openTime: string;
  closeTime: string;
  venue: string;
  area: string;
  price: string;
  djs: string[];
  tags: string[];
  ticketUrl: string;
  flyerUrl: string;
  items: AffiliateDraft[];
};

const fake =
  "これは実在しないサンプルイベントです, 画面確認用の架空のアニクラです。会場も出演者もすべて架空です。";

export const sampleEvents: SampleEvent[] = [
  {
    id: "sample-sakura",
    title: "【サンプル】桜ノ回路 vol.0",
    description: fake,
    date: "2026-12-18",
    openTime: "18:00",
    closeTime: "22:30",
    venue: "架空ライブハウス「ネオン桜」",
    area: "渋谷",
    price: "前売 ¥2,000 / 当日 ¥2,500（1ドリンク別）",
    djs: ["DJサンプル・アオイ", "DJサンプル・レン"],
    tags: ["アニソン", "ボカロ"],
    ticketUrl: "https://example.com/sample-ticket-sakura",
    flyerUrl: "/flyers/flyer-sakura.jpg",
    items: [
      {
        title: "【サンプル】架空CD『桜ノ回路』",
        url: "https://www.amazon.co.jp/s?k=%E6%9E%B6%E7%A9%BA%E3%82%B3%E3%83%B3%E3%83%91",
        imageUrl: "/flyers/merch-cd.jpg",
        priceLabel: "¥3,300",
        merchant: "amazon",
      },
      {
        title: "【サンプル】架空マフラータオル",
        url: "https://example.com/sample-towel",
        imageUrl: "/flyers/merch-towel.jpg",
        priceLabel: "¥2,200",
        merchant: "other",
      },
    ],
  },
  {
    id: "sample-circuit",
    title: "【サンプル】基板実験室",
    description: fake,
    date: "2026-12-20",
    openTime: "14:00",
    closeTime: "18:00",
    venue: "架空スペース「基板の部屋」",
    area: "秋葉原",
    price: "¥1,500（1ドリンク別）",
    djs: ["DJ架空ネオン", "VJサンプル・ユキ"],
    tags: ["ボカロ", "VTuber"],
    ticketUrl: "https://example.com/sample-ticket-circuit",
    flyerUrl: "/flyers/flyer-circuit.jpg",
    items: [],
  },
  {
    id: "sample-midnight",
    title: "【サンプル】真夜中の五線紙",
    description: fake,
    date: "2026-12-26",
    openTime: "23:00",
    closeTime: "05:00",
    venue: "架空バー「真夜中の五線紙」",
    area: "新宿",
    price: "¥3,000（1ドリンク込）",
    djs: ["DJサンプル・アオイ"],
    tags: ["アニソン", "深夜"],
    ticketUrl: "https://example.com/sample-ticket-midnight",
    flyerUrl: "/flyers/flyer-midnight.jpg",
    items: [
      {
        title: "【サンプル】架空アナログレコード",
        url: "https://example.com/sample-vinyl",
        imageUrl: "/flyers/merch-vinyl.jpg",
        priceLabel: "¥4,400",
        merchant: "other",
      },
    ],
  },
  {
    id: "sample-countdown",
    title: "【サンプル】存在しないカウントダウン",
    description: `${fake} 年末の実在イベントではありません。`,
    date: "2026-12-31",
    openTime: "22:00",
    closeTime: "05:00",
    venue: "架空ホール「零時の舞台裏」",
    area: "新宿",
    price: "前売 ¥4,000 / 当日 ¥4,500",
    djs: ["DJサンプル・レン", "DJ架空ネオン"],
    tags: ["アニソン", "ボカロ", "深夜"],
    ticketUrl: "https://example.com/sample-ticket-countdown",
    flyerUrl: "/flyers/flyer-countdown.jpg",
    items: [],
  },
  {
    id: "sample-record",
    title: "【サンプル】レコードの影、午後",
    description: fake,
    date: "2027-01-10",
    openTime: "15:00",
    closeTime: "19:00",
    venue: "架空カフェ「レコードの影」",
    area: "下北沢",
    price: "無料（1オーダー制）",
    djs: ["DJサンプル・レン"],
    tags: ["アニソン", "ゲーム音楽"],
    ticketUrl: "https://example.com/sample-ticket-record",
    flyerUrl: "/flyers/flyer-record.jpg",
    items: [],
  },
  {
    id: "sample-dawn",
    title: "【サンプル】電脳初日の出はやりません",
    description: fake,
    date: "2027-01-17",
    openTime: "18:00",
    closeTime: "23:00",
    venue: "架空クラブ「水平線」",
    area: "渋谷",
    price: "¥2,500（1ドリンク別）",
    djs: ["VJサンプル・ユキ", "DJ架空ネオン"],
    tags: ["ボカロ", "VTuber"],
    ticketUrl: "https://example.com/sample-ticket-dawn",
    flyerUrl: "/flyers/flyer-dawn.jpg",
    items: [],
  },
  {
    id: "sample-no-flyer",
    title: "【サンプル】フライヤー未着の夜",
    description: `${fake} 画像がないときのポスター枠の見本です。`,
    date: "2026-12-27",
    openTime: "19:00",
    closeTime: "23:30",
    venue: "架空ルーム「名前のない箱」",
    area: "中野",
    price: "¥1,000",
    djs: ["DJサンプル・アオイ"],
    tags: ["アニソン"],
    ticketUrl: "",
    flyerUrl: "",
    items: [],
  },
];

export const sampleSettings = {
  amazonTag: "sample-22",
  a8Html: "",
  moshimoHtml: "",
  bannerTitle: "【サンプル】架空ヘッドホン",
  bannerBody: "この枠はアフィリエイト広告の見本です。商品は実在しません。",
  bannerUrl: "https://example.com/sample-headphones",
  bannerImage: "/flyers/banner-headphones.jpg",
};
