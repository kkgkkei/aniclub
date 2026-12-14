import type { EventSeed } from "./types";

/**
 * 実在イベント（X の告知投稿から採録）。
 * 告知に書かれていた項目だけを入れ、書かれていないものは空のままにしています。
 * sourceUrl は根拠にした告知ポストです。
 * 追加するときは seed バージョン（SEED_VERSION）も更新してください。
 */
export const SEED_VERSION = "2026-12-15-x1";

/** フライヤー画像を追加した版。flyer_url が空のシード行にだけ画像パスを入れます。 */
export const FLYER_VERSION = "2026-12-15-flyers2";

export const realEvents: EventSeed[] = [
  {
    "id": "x-2132400202635977176",
    "title": "こすのん vol.184",
    "description": "",
    "date": "2026-12-15",
    "openTime": "19:00",
    "closeTime": "22:30",
    "venue": "シアターギルド代官山",
    "area": "代官山",
    "price": "¥2,000/1D（キャッシュレスのみ）",
    "djs": [],
    "tags": [],
    "ticketUrl": "",
    "sourceUrl": "https://x.com/shgnzr/status/2132400202635977176",
    "flyerUrl": "/flyers/x-2132400202635977176.jpg"
  },
  {
    "id": "x-2132467215815610397",
    "title": "えぼりゅ",
    "description": "週の真ん中のアニソンDJパーティ。",
    "date": "2026-12-16",
    "openTime": "18:00",
    "closeTime": "",
    "venue": "BECK AKIBA",
    "area": "秋葉原",
    "price": "¥2,500（2ドリンク付）／コスプレ割 ¥500",
    "djs": [
      "わかさまちゃん（ゲスト）"
    ],
    "tags": [
      "アニソン"
    ],
    "ticketUrl": "",
    "sourceUrl": "https://x.com/AvolutionTokyo/status/2132467215815610397",
    "flyerUrl": "/flyers/x-2132467215815610397.jpg"
  },
  {
    "id": "x-2132434242361573684",
    "title": "センチュリー20/21 Vol.12",
    "description": "2021年までの懐かしいアニソンがかかるイベント。参加表明で割引。",
    "date": "2026-12-17",
    "openTime": "19:00",
    "closeTime": "",
    "venue": "秋葉原雷神2F",
    "area": "秋葉原",
    "price": "",
    "djs": [
      "96HiME（ゲスト）"
    ],
    "tags": [
      "アニソン"
    ],
    "ticketUrl": "",
    "sourceUrl": "https://x.com/anicafe_RAIZEEN/status/2132434242361573684",
    "flyerUrl": "/flyers/x-2132434242361573684.jpg"
  },
  {
    "id": "x-2132398608268026305",
    "title": "DJアニメくん",
    "description": "今期アニメ中心の原曲アニクラ。",
    "date": "2026-12-18",
    "openTime": "",
    "closeTime": "",
    "venue": "bar necco",
    "area": "愛媛（松山）",
    "price": "",
    "djs": [],
    "tags": [
      "アニソン"
    ],
    "ticketUrl": "",
    "sourceUrl": "https://x.com/reLeaf_6/status/2132398608268026305",
    "flyerUrl": "/flyers/x-2132398608268026305.jpg"
  },
  {
    "id": "x-2132437029040595453",
    "title": "エーファイル vol.67",
    "description": "アニソンDJ×コスプレ。公式ポストへの「いいね」か「参加します」リプで当日500円OFF。",
    "date": "2026-12-19",
    "openTime": "12:30",
    "closeTime": "19:00",
    "venue": "KOFU SPACE 101",
    "area": "甲府",
    "price": "",
    "djs": [],
    "tags": [
      "アニソン"
    ],
    "ticketUrl": "",
    "sourceUrl": "https://x.com/yousuke_yui/status/2132437029040595453",
    "flyerUrl": "/flyers/x-2132437029040595453.jpg"
  },
  {
    "id": "x-2132047271500071085",
    "title": "アナログアニごっつ！vol.2",
    "description": "懐かしの名盤からレア盤まですべてアナログレコードで流すアニソンDJイベント。",
    "date": "2026-12-20",
    "openTime": "16:00",
    "closeTime": "",
    "venue": "なんば紅鶴（難波 日宝河原町会館4F）",
    "area": "大阪",
    "price": "¥1,500＋1D別",
    "djs": [
      "masuzoe3",
      "あちゃぴん",
      "hidaka",
      "Shammy",
      "テラマンチャ寺田",
      "マタムネ"
    ],
    "tags": [
      "アニソン"
    ],
    "ticketUrl": "",
    "sourceUrl": "https://x.com/misonoanigods/status/2132047271500071085",
    "flyerUrl": "/flyers/x-2132047271500071085.jpg"
  },
  {
    "id": "x-2132056686542135686",
    "title": "5年アニクラ Vol.50",
    "description": "",
    "date": "2026-12-22",
    "openTime": "19:00",
    "closeTime": "",
    "venue": "秋葉原雷神2F",
    "area": "秋葉原",
    "price": "¥2,000（1D付／ツイプラ参加で500円割引）",
    "djs": [],
    "tags": [
      "アニソン"
    ],
    "ticketUrl": "",
    "sourceUrl": "https://x.com/anicafe_RAIZEEN/status/2132056686542135686",
    "flyerUrl": "/flyers/x-2132056686542135686.jpg"
  },
  {
    "id": "x-2132064235773632954",
    "title": "セカイとミライ vol.16",
    "description": "コンテンツ系ボカクラ。今回は「マジミラ」と「プロセカ」にフォーカス。VJ：shind、Izumiz。",
    "date": "2026-12-22",
    "openTime": "19:00",
    "closeTime": "",
    "venue": "秋葉原雷神",
    "area": "秋葉原",
    "price": "",
    "djs": [
      "Vtea（ゲスト）",
      "ツナ（ゲスト）"
    ],
    "tags": [
      "ボカロ"
    ],
    "ticketUrl": "",
    "sourceUrl": "https://x.com/anicafe_RAIZEEN/status/2132064235773632954",
    "flyerUrl": "/flyers/x-2132064235773632954.jpg"
  },
  {
    "id": "x-2132049135956316325",
    "title": "EMotionCapture（エモきゃぶ）",
    "description": "学生団体Cross NotesによるVtuber・Vsinger楽曲中心イベント。",
    "date": "2026-12-23",
    "openTime": "19:00",
    "closeTime": "23:00",
    "venue": "秋葉原雷神3F",
    "area": "秋葉原",
    "price": "¥1,500＋1D（Twipla割 ¥1,000＋1D）",
    "djs": [],
    "tags": [
      "VTuber"
    ],
    "ticketUrl": "",
    "sourceUrl": "https://x.com/anicafe_RAIZEEN/status/2132049135956316325",
    "flyerUrl": "/flyers/x-2132049135956316325.jpg"
  },
  {
    "id": "x-2132388945086361859",
    "title": "ロクアニ Vol.16",
    "description": "「ロックなアニソン」のDJイベント。",
    "date": "2026-12-23",
    "openTime": "19:00",
    "closeTime": "",
    "venue": "秋葉原雷神2F",
    "area": "秋葉原",
    "price": "",
    "djs": [],
    "tags": [
      "アニソン"
    ],
    "ticketUrl": "",
    "sourceUrl": "https://x.com/anicafe_RAIZEEN/status/2132388945086361859",
    "flyerUrl": "/flyers/x-2132388945086361859.jpg"
  },
  {
    "id": "x-2132520672324968616",
    "title": "めがねないと Vol.2",
    "description": "出演者の告知より。",
    "date": "2026-12-24",
    "openTime": "",
    "closeTime": "",
    "venue": "",
    "area": "",
    "price": "",
    "djs": [],
    "tags": [],
    "ticketUrl": "",
    "sourceUrl": "https://x.com/r__sud/status/2132520672324968616",
    "flyerUrl": "/flyers/x-2132520672324968616.jpg"
  },
  {
    "id": "x-2130633562546176036",
    "title": "Virtual AID vol.12",
    "description": "名古屋発・VTuber楽曲メインのDJイベント。2026年ラスト開催。VJ：おうい。",
    "date": "2026-12-26",
    "openTime": "13:00",
    "closeTime": "19:00",
    "venue": "栄RELATION",
    "area": "名古屋",
    "price": "¥3,000（参加表明 ¥2,600）／1D付",
    "djs": [
      "AutuMxxxN（ゲスト）",
      "くろぴか（ゲスト）"
    ],
    "tags": [
      "VTuber"
    ],
    "ticketUrl": "",
    "sourceUrl": "https://x.com/virtual_aid_of/status/2130633562546176036",
    "flyerUrl": "/flyers/x-2130633562546176036.jpg"
  },
  {
    "id": "x-2132343604890705937",
    "title": "Subculture Splash! Part.3（さぶすぷ）",
    "description": "",
    "date": "2026-12-26",
    "openTime": "24:00",
    "closeTime": "28:40",
    "venue": "秋葉原雷神3F",
    "area": "秋葉原",
    "price": "¥2,000＋1D（500円）",
    "djs": [],
    "tags": [],
    "ticketUrl": "",
    "sourceUrl": "https://x.com/anicafe_RAIZEEN/status/2132343604890705937",
    "flyerUrl": "/flyers/x-2132343604890705937.jpg"
  },
  {
    "id": "x-2132485020468105712",
    "title": "n年アニクラ Leap.2（5年アニクラ スピンオフ）",
    "description": "2007年〜2017年のアニメOP・ED・挿入歌が流れます。",
    "date": "2026-12-27",
    "openTime": "14:00",
    "closeTime": "23:00",
    "venue": "秋葉原雷神2F",
    "area": "秋葉原",
    "price": "¥2,500（1D付）",
    "djs": [],
    "tags": [
      "アニソン"
    ],
    "ticketUrl": "",
    "sourceUrl": "https://x.com/inotti_y/status/2132485020468105712",
    "flyerUrl": "/flyers/x-2132485020468105712.jpg"
  },
  {
    "id": "x-2132365642523365784",
    "title": "アニソン紅白歌合戦2026（アニクラ紅白）",
    "description": "年末恒例のアニクラ合戦。",
    "date": "2026-12-28",
    "openTime": "19:00",
    "closeTime": "23:00",
    "venue": "秋葉原雷神2F",
    "area": "秋葉原",
    "price": "¥2,000（1D付／Twipla参加表明で500円OFF）",
    "djs": [],
    "tags": [
      "アニソン"
    ],
    "ticketUrl": "",
    "sourceUrl": "https://x.com/SHIROBAKO1997/status/2132365642523365784",
    "flyerUrl": "/flyers/x-2132365642523365784.jpg"
  },
  {
    "id": "x-2132466122981273845",
    "title": "冬の宴2026",
    "description": "「今年のアニクラの総決算」。ゲボナイ／ヲタキラ／きつたぬEX／そーアニ など複数のアニクラが出演。",
    "date": "2026-12-29",
    "openTime": "",
    "closeTime": "",
    "venue": "CLUB CITTA'",
    "area": "川崎",
    "price": "",
    "djs": [],
    "tags": [
      "アニソン"
    ],
    "ticketUrl": "",
    "sourceUrl": "https://x.com/kanata_fish/status/2132466122981273845",
    "flyerUrl": "/flyers/x-2132466122981273845.jpg"
  },
  {
    "id": "x-2132497180132819258",
    "title": "平日のアニトト 年末スペシャル",
    "description": "デイタイム開催の年末スペシャル。VJ：マシュー／くらやみのいる／世龍。スタッフ：みいエル、みらい・ディゴリー、かえ、ニューすずしん。12/30・12/31限定でRラウンジのリストバンドを配る企画にも参加。",
    "date": "2026-12-30",
    "openTime": "15:00",
    "closeTime": "22:00",
    "venue": "渋谷R-LOUNGE 7F",
    "area": "渋谷",
    "price": "¥1,500/1D",
    "djs": [
      "iuri",
      "えのきづ",
      "hiro",
      "GuySaaN",
      "MORI",
      "佳乃",
      "えあ",
      "ぶなしめじ",
      "きょろぽちゃ",
      "うかせらい",
      "sohganizer",
      "DJ HIROMASA",
      "mirror"
    ],
    "tags": [
      "アニソン"
    ],
    "ticketUrl": "",
    "sourceUrl": "https://x.com/mirror_nation/status/2132497180132819258",
    "flyerUrl": "/flyers/x-2132497180132819258.jpg"
  },
  {
    "id": "x-2131561211682832760",
    "title": "COUNT DOWN CAOFF WEST220 2026→2027",
    "description": "カウントダウン開催。2026年アニソンランキング企画あり。",
    "date": "2026-12-31",
    "openTime": "22:00",
    "closeTime": "29:00",
    "venue": "club vijon（北堀江）",
    "area": "大阪",
    "price": "",
    "djs": [],
    "tags": [
      "アニソン"
    ],
    "ticketUrl": "",
    "sourceUrl": "https://x.com/CAOFF_WEST/status/2131561211682832760",
    "flyerUrl": "/flyers/x-2131561211682832760.jpg"
  },
  {
    "id": "x-2132471592710234250",
    "title": "新年から始めるアニクラ",
    "description": "新年一発目のアニソンオールDJイベント。当日バーカンもあり。",
    "date": "2027-01-01",
    "openTime": "14:00",
    "closeTime": "",
    "venue": "御徒町KKP",
    "area": "御徒町",
    "price": "¥2,700（1D付／参加表明500円引き）",
    "djs": [],
    "tags": [
      "アニソン"
    ],
    "ticketUrl": "",
    "sourceUrl": "https://x.com/yusay_4/status/2132471592710234250",
    "flyerUrl": "/flyers/x-2132471592710234250.jpg"
  },
  {
    "id": "x-2132143351495606746",
    "title": "ぎふヲタフェス「柳カル大作戦」",
    "description": "アニソンDJノンストップ、コスプレ選手権、フードブースなど。",
    "date": "2027-01-03",
    "openTime": "11:00",
    "closeTime": "17:00",
    "venue": "JR岐阜駅前 信長ゆめ広場",
    "area": "岐阜",
    "price": "入場無料",
    "djs": [],
    "tags": [
      "アニソン"
    ],
    "ticketUrl": "",
    "sourceUrl": "https://x.com/gifu_wota_fes/status/2132143351495606746",
    "flyerUrl": "/flyers/x-2132143351495606746.jpg"
  },
  {
    "id": "x-2131655589990367402",
    "title": "宇都宮アニソン万博 vol.12",
    "description": "野外アニクラ。",
    "date": "2027-01-03",
    "openTime": "12:00",
    "closeTime": "",
    "venue": "オリオンスクエア",
    "area": "宇都宮",
    "price": "",
    "djs": [],
    "tags": [
      "アニソン"
    ],
    "ticketUrl": "",
    "sourceUrl": "https://x.com/fujimoto0311/status/2131655589990367402",
    "flyerUrl": "/flyers/x-2131655589990367402.jpg"
  },
  {
    "id": "x-2131943440074358854",
    "title": "踊る大特撮ロボ",
    "description": "特撮・ロボット＆メカ物ソングのイベント。会場でリクエスト可能。",
    "date": "2027-01-03",
    "openTime": "19:00",
    "closeTime": "",
    "venue": "秋葉原雷神2F",
    "area": "秋葉原",
    "price": "",
    "djs": [],
    "tags": [],
    "ticketUrl": "",
    "sourceUrl": "https://x.com/anicafe_RAIZEEN/status/2131943440074358854",
    "flyerUrl": "/flyers/x-2131943440074358854.jpg"
  },
  {
    "id": "x-2129736038281343120",
    "title": "FAIンダー",
    "description": "マニアックなジャンルや意外性のあるジャンルがかかるDJイベント。",
    "date": "2027-01-07",
    "openTime": "19:00",
    "closeTime": "23:00",
    "venue": "FAI AOYAMA",
    "area": "青山",
    "price": "",
    "djs": [],
    "tags": [],
    "ticketUrl": "",
    "sourceUrl": "https://x.com/tkymsandayo/status/2129736038281343120",
    "flyerUrl": "/flyers/x-2129736038281343120.jpg"
  },
  {
    "id": "x-2131313035818013021",
    "title": "おしばに 〜お縛りあにくら〜",
    "description": "新年1発目のアニクラ。今回の縛りは【楽器】。",
    "date": "2027-01-08",
    "openTime": "22:30",
    "closeTime": "28:20",
    "venue": "MAHARAJA ANNEX",
    "area": "六本木",
    "price": "入場無料",
    "djs": [],
    "tags": [
      "アニソン"
    ],
    "ticketUrl": "",
    "sourceUrl": "https://x.com/shgnzr/status/2131313035818013021",
    "flyerUrl": "/flyers/x-2131313035818013021.jpg"
  },
  {
    "id": "x-2132412250770272765",
    "title": "VOCALOID FREAK VOL.167（ボカフリ）",
    "description": "ボーカロイドオンリーDJパーティ。",
    "date": "2027-01-09",
    "openTime": "13:00",
    "closeTime": "",
    "venue": "渋谷Z MARUYAMA",
    "area": "渋谷",
    "price": "",
    "djs": [
      "あんたれすP（ゲスト）"
    ],
    "tags": [
      "ボカロ"
    ],
    "ticketUrl": "",
    "sourceUrl": "https://x.com/sukimono_V_F/status/2132412250770272765",
    "flyerUrl": "/flyers/x-2132412250770272765.jpg"
  },
  {
    "id": "x-2130278900832068016",
    "title": "ANCIENT TIMES 第16巻（えんたい）",
    "description": "2004年までの古アニソンDJイベント。",
    "date": "2027-01-09",
    "openTime": "13:00",
    "closeTime": "19:00",
    "venue": "月あかり夢てらす",
    "area": "川崎",
    "price": "",
    "djs": [],
    "tags": [
      "アニソン"
    ],
    "ticketUrl": "",
    "sourceUrl": "https://x.com/sacurea_sbr55/status/2130278900832068016",
    "flyerUrl": "/flyers/x-2130278900832068016.jpg"
  },
  {
    "id": "x-2132133311028007116",
    "title": "AniMaze 番外編 秘密の庭 — The First Gate —",
    "description": "savage genius Presents。出演：savage genius、bamboo（milktub）、Faylan、yozuca*、ささかまリス子。VJ：NOMU、O.A.：AnnA。ライブ＋DJ。OPENは15:15。",
    "date": "2027-01-09",
    "openTime": "15:15",
    "closeTime": "",
    "venue": "秋葉原MOGRA",
    "area": "秋葉原",
    "price": "一般 ¥5,000／特別 ¥10,000",
    "djs": [
      "behemoth",
      "木下"
    ],
    "tags": [
      "アニソン"
    ],
    "ticketUrl": "",
    "sourceUrl": "https://x.com/aa_sg/status/2132133311028007116",
    "flyerUrl": "/flyers/x-2132133311028007116.jpg"
  },
  {
    "id": "x-2131935889937043902",
    "title": "マスクラ研 15（新年会）",
    "description": "女性声優の楽曲を中心にした新年会。",
    "date": "2027-01-10",
    "openTime": "14:00",
    "closeTime": "",
    "venue": "秋葉原雷神3F",
    "area": "秋葉原",
    "price": "¥2,000（1ドリンク込）",
    "djs": [],
    "tags": [],
    "ticketUrl": "",
    "sourceUrl": "https://x.com/anicafe_RAIZEEN/status/2131935889937043902",
    "flyerUrl": "/flyers/x-2131935889937043902.jpg"
  },
  {
    "id": "x-2130966251241402685",
    "title": "VOCALOID BOILER（ボカボイラー）新年回",
    "description": "ボカロ6割以上のボイラールームスタイル。参加表明の方法が変更。",
    "date": "2027-01-15",
    "openTime": "22:50",
    "closeTime": "",
    "venue": "なんばMILULARI Legacy",
    "area": "大阪",
    "price": "当日 ¥3,100／前売 ¥2,600／学割 ¥2,100（1D込）",
    "djs": [],
    "tags": [
      "ボカロ"
    ],
    "ticketUrl": "",
    "sourceUrl": "https://x.com/milulari/status/2130966251241402685",
    "flyerUrl": "/flyers/x-2130966251241402685.jpg"
  },
  {
    "id": "x-2132490523491631359",
    "title": "パークビーツ 5周年",
    "description": "「毎回異常に盛り上がる超パーティー系アニクラ」（出演者の告知より）。",
    "date": "2027-01-16",
    "openTime": "",
    "closeTime": "",
    "venue": "",
    "area": "",
    "price": "",
    "djs": [],
    "tags": [
      "アニソン"
    ],
    "ticketUrl": "",
    "sourceUrl": "https://x.com/djshimamura/status/2132490523491631359",
    "flyerUrl": "/flyers/x-2132490523491631359.jpg"
  },
  {
    "id": "x-2131715546597179412",
    "title": "Vocaloid Standard Regulation VOL.10（ボカスタレ）",
    "description": "ボーカロイドオンリーDJパーティ。",
    "date": "2027-01-16",
    "openTime": "14:00",
    "closeTime": "",
    "venue": "渋谷R LOUNGE",
    "area": "渋谷",
    "price": "",
    "djs": [],
    "tags": [
      "ボカロ"
    ],
    "ticketUrl": "",
    "sourceUrl": "https://x.com/VocaStr_3year/status/2131715546597179412",
    "flyerUrl": "/flyers/x-2131715546597179412.jpg"
  },
  {
    "id": "x-2130982756561854539",
    "title": "ヘラボカ vol.2",
    "description": "「やみ（闇・病み）」をテーマにしたダークなボカロDJイベント。Twiplaの「参加する」登録で入場割引。",
    "date": "2027-01-17",
    "openTime": "12:50",
    "closeTime": "",
    "venue": "なんばMILULARI Legacy",
    "area": "大阪",
    "price": "",
    "djs": [],
    "tags": [
      "ボカロ"
    ],
    "ticketUrl": "",
    "sourceUrl": "https://x.com/ema_wired/status/2130982756561854539",
    "flyerUrl": "/flyers/x-2130982756561854539.jpg"
  },
  {
    "id": "x-2131701964476121237",
    "title": "ボカニソン（VocAnison）Vol.3 ＆ 2周年記念回",
    "description": "アニソンとボカロが交互に流れるDJイベント。ツイプラ登録で500円OFF。",
    "date": "2027-01-17",
    "openTime": "15:00",
    "closeTime": "22:00",
    "venue": "秋葉原雷神3F",
    "area": "秋葉原",
    "price": "",
    "djs": [],
    "tags": [
      "アニソン",
      "ボカロ"
    ],
    "ticketUrl": "",
    "sourceUrl": "https://x.com/vocanison/status/2131701964476121237",
    "flyerUrl": "/flyers/x-2131701964476121237.jpg"
  },
  {
    "id": "x-2131333043386564955",
    "title": "第1回 あめたもるふぉ〜ぜ",
    "description": "オールジャンルイベント。今回は【ボカロ・女性向け作品】特集。コスプレ参加歓迎。",
    "date": "2027-01-17",
    "openTime": "15:00",
    "closeTime": "21:30",
    "venue": "六本木MAHARAJA ANNEX 7F",
    "area": "六本木",
    "price": "",
    "djs": [],
    "tags": [
      "ボカロ"
    ],
    "ticketUrl": "",
    "sourceUrl": "https://x.com/AMETA_cos/status/2131333043386564955",
    "flyerUrl": "/flyers/x-2131333043386564955.jpg"
  },
  {
    "id": "x-2130960066409062806",
    "title": "Another VOCALOID（アナボカ）vol.2",
    "description": "いろいろな合成音声に出会うボカクラ。",
    "date": "2027-01-23",
    "openTime": "13:00",
    "closeTime": "",
    "venue": "なんばMILULARI Legacy",
    "area": "大阪",
    "price": "DOOR ¥3,100／Twipla割 ¥2,600",
    "djs": [],
    "tags": [
      "ボカロ"
    ],
    "ticketUrl": "",
    "sourceUrl": "https://x.com/Another_VOC/status/2130960066409062806",
    "flyerUrl": "/flyers/x-2130960066409062806.jpg"
  },
  {
    "id": "x-2132406273719312475",
    "title": "holo▷IGNITE Vol.7",
    "description": "hololive楽曲OnlyのDJイベント。",
    "date": "2027-01-23",
    "openTime": "14:00",
    "closeTime": "18:00",
    "venue": "秋葉原雷神3F",
    "area": "秋葉原",
    "price": "¥2,500/1D",
    "djs": [],
    "tags": [
      "VTuber"
    ],
    "ticketUrl": "",
    "sourceUrl": "https://x.com/makooooooo7/status/2132406273719312475",
    "flyerUrl": "/flyers/x-2132406273719312475.jpg"
  },
  {
    "id": "x-2130644785841188953",
    "title": "第3回 お前がボカロになるんだよ！（おまボカ）",
    "description": "DJは全員ボカロのコスプレ。コスプレや法被、フルグラTなど好きな服で楽しむコンセプトのボカクラ。",
    "date": "2027-01-23",
    "openTime": "14:30",
    "closeTime": "",
    "venue": "沼袋section9",
    "area": "沼袋",
    "price": "",
    "djs": [],
    "tags": [
      "ボカロ"
    ],
    "ticketUrl": "",
    "sourceUrl": "https://x.com/OmaVOCA_club/status/2130644785841188953",
    "flyerUrl": "/flyers/x-2130644785841188953.jpg"
  },
  {
    "id": "x-2130979821383737595",
    "title": "ナドビ 7周年",
    "description": "DJに加え、霧島若歌さんのLIVEあり。",
    "date": "2027-01-23",
    "openTime": "24:00",
    "closeTime": "29:00",
    "venue": "月あかり夢てらす",
    "area": "川崎",
    "price": "",
    "djs": [],
    "tags": [
      "アニソン"
    ],
    "ticketUrl": "",
    "sourceUrl": "https://x.com/iuri_1704/status/2130979821383737595",
    "flyerUrl": "/flyers/x-2130979821383737595.jpg"
  },
  {
    "id": "x-2130594181957775839",
    "title": "肉バル アニソンナイト",
    "description": "ビュッフェ付きアニソンDJイベント。要予約。START 19:00、23時以降アフターあり。",
    "date": "2027-01-28",
    "openTime": "18:00",
    "closeTime": "23:00",
    "venue": "OINGO BOINGO（浦添市安波茶2-1-6）",
    "area": "沖縄（浦添）",
    "price": "",
    "djs": [],
    "tags": [
      "アニソン"
    ],
    "ticketUrl": "",
    "sourceUrl": "https://x.com/funnybunnyken/status/2130594181957775839",
    "flyerUrl": "/flyers/x-2130594181957775839.jpg"
  },
  {
    "id": "x-2131229060965732850",
    "title": "VocaCraves（ボカクレ）",
    "description": "VOCALOID×Trance＆Bassmusicイベント。",
    "date": "2027-01-30",
    "openTime": "13:00",
    "closeTime": "",
    "venue": "岩国ロックカントリー（T-est Building Marifu）",
    "area": "山口（岩国）",
    "price": "Door ¥3,000（1D込）",
    "djs": [],
    "tags": [
      "ボカロ"
    ],
    "ticketUrl": "",
    "sourceUrl": "https://x.com/KABAOnithm/status/2131229060965732850",
    "flyerUrl": "/flyers/x-2131229060965732850.jpg"
  },
  {
    "id": "x-2132434221776122231",
    "title": "ぼかてぇちゃーむ（歌い手ぇてぇ × ボカチャーム）",
    "description": "歌い手楽曲、歌ってみた、ボカロ＆ボカロP関連楽曲まで楽しめるコラボDJイベント。",
    "date": "2027-01-30",
    "openTime": "13:00",
    "closeTime": "19:00",
    "venue": "Music BARあみゅ〜ず",
    "area": "新潟（古町）",
    "price": "参加表明で ¥2,500（1D付）",
    "djs": [],
    "tags": [
      "ボカロ"
    ],
    "ticketUrl": "",
    "sourceUrl": "https://x.com/KA_mi_RU/status/2132434221776122231",
    "flyerUrl": "/flyers/x-2132434221776122231.jpg"
  },
  {
    "id": "x-2130232917158982018",
    "title": "シブヤノアニクラ vol.5 1st Anniversary Special",
    "description": "アニソン原曲中心。新レギュラーを迎えてリニューアル。",
    "date": "2027-01-31",
    "openTime": "14:00",
    "closeTime": "20:00",
    "venue": "R LOUNGE 7F",
    "area": "渋谷",
    "price": "",
    "djs": [],
    "tags": [
      "アニソン"
    ],
    "ticketUrl": "",
    "sourceUrl": "https://x.com/tamutamu624/status/2130232917158982018",
    "flyerUrl": "/flyers/x-2130232917158982018.jpg"
  },
  {
    "id": "x-2132432705564594625",
    "title": "アハンウフン女よ〜んアニクラ〜第1章〜",
    "description": "出演者は全員女性。",
    "date": "2027-02-06",
    "openTime": "13:00",
    "closeTime": "",
    "venue": "沼袋section 9",
    "area": "沼袋",
    "price": "",
    "djs": [],
    "tags": [
      "アニソン"
    ],
    "ticketUrl": "",
    "sourceUrl": "https://x.com/z_pinchan/status/2132432705564594625",
    "flyerUrl": ""
  },
  {
    "id": "x-2131376164132557291",
    "title": "ボカとわ 雪ミクSP2027",
    "description": "雪ミク開催期間のボカロDJイベント。",
    "date": "2027-02-07",
    "openTime": "13:00",
    "closeTime": "21:00",
    "venue": "札幌BAR LOCOTONTE",
    "area": "札幌",
    "price": "¥3,000（1D付）／割引 ¥2,500",
    "djs": [],
    "tags": [
      "ボカロ"
    ],
    "ticketUrl": "",
    "sourceUrl": "https://x.com/yutrium_39/status/2131376164132557291",
    "flyerUrl": "/flyers/x-2131376164132557291.jpg"
  },
  {
    "id": "x-2132267118330892490",
    "title": "FAIなるふぁんたじー",
    "description": "ゲーソン、J-POP、アニソン、ボカロなんでもありのDJイベント。メンバーは続報あり。",
    "date": "2027-02-18",
    "openTime": "",
    "closeTime": "",
    "venue": "",
    "area": "",
    "price": "",
    "djs": [],
    "tags": [
      "アニソン",
      "ボカロ"
    ],
    "ticketUrl": "",
    "sourceUrl": "https://x.com/tkymsandayo/status/2132267118330892490",
    "flyerUrl": "/flyers/x-2132267118330892490.jpg"
  },
  {
    "id": "x-2132450177449652600",
    "title": "オタホイ",
    "description": "福岡発の懐古系アニクラ。",
    "date": "2027-02-21",
    "openTime": "",
    "closeTime": "",
    "venue": "",
    "area": "福岡",
    "price": "",
    "djs": [],
    "tags": [
      "アニソン"
    ],
    "ticketUrl": "",
    "sourceUrl": "https://x.com/kouta25djk/status/2132450177449652600",
    "flyerUrl": "/flyers/x-2132450177449652600.jpg"
  },
  {
    "id": "x-2132391016225464763",
    "title": "アニクラ無法地帯一歩手前 vol.17",
    "description": "終了は19時半頃。事前登録で割引あり。",
    "date": "2027-02-21",
    "openTime": "13:00",
    "closeTime": "19:30",
    "venue": "新宿azito",
    "area": "新宿",
    "price": "¥3,500（1ドリンク付）",
    "djs": [],
    "tags": [
      "アニソン"
    ],
    "ticketUrl": "",
    "sourceUrl": "https://x.com/monokumaP/status/2132391016225464763",
    "flyerUrl": ""
  },
  {
    "id": "x-2131706882439954715",
    "title": "UNITE NOTES 同窓会（UN同窓会）",
    "description": "声サ連アニクラ発足10年を祝う、OBと現役生が集う同窓会。出演者は後日公開予定。",
    "date": "2027-02-27",
    "openTime": "14:00",
    "closeTime": "",
    "venue": "月あかり夢てらす",
    "area": "川崎",
    "price": "",
    "djs": [],
    "tags": [
      "アニソン"
    ],
    "ticketUrl": "",
    "sourceUrl": "https://x.com/unite_notes/status/2131706882439954715",
    "flyerUrl": "/flyers/x-2131706882439954715.jpg"
  }
];
