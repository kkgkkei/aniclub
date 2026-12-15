# 関連グッズ（TOP・イベントページ）の更新方法

データ: src/lib/related-goods.json（checkedAt = 確認日）
表示: src/components/related-goods.tsx

- TOP の「関連グッズ」に、Vの新曲 / 今期アニメ主題歌 / ボカロ / DJ機材 の商品カード（ジャケット・商品画像つき）を横スクロールで表示し、最後にカテゴリ検索のリンクを並べる。
- イベントページでは、タグ・タイトルから ボカロ → vocaloid、VTuber → vtuber、それ以外のアニソン系 → anime のセクションを小さく表示する。
- リンクは withAmazonTag で管理画面の Amazon アソシエイトタグが付く。価格は載せない。

## リンクのルール

- 商品カードの url は **Amazon.co.jp の商品ページ（https://www.amazon.co.jp/dp/ASIN）だけ**を使う。
- **検索リンク（https://www.amazon.co.jp/s?k=...）は使わない。** 検索結果が0件（「検索クエリに一致する結果はありません」）になることがあるため。
- CD / Blu-ray のほか、Amazon Music のデジタル（MP3）の商品ページも /dp/ASIN を持つので使ってよい。
- ASIN は商品ページを開いて、タイトル（とアーティスト）が一致することを確認したものだけを使う。ASIN・タイトル・価格・発売日を推測で書かない。
- Amazon に商品ページが無い曲（配信予定・Amazon 未配信など）はカードにしない。同じセクションの、商品ページがある最近のリリースに差し替え、各セクション4件以上を保つ。
- 画像は Amazon の商品画像（m.media-amazon.com/images/I/... を _AC_SL200_.jpg にしたもの）を優先する。

## 更新手順

1. Vの新曲: iTunes Search API で確認する。
   curl "https://itunes.apple.com/search?term=ホロライブ&country=jp&media=music&entity=album"
   アーティスト名（星街すいせい、不破湊 など）でも検索し、直近1〜2か月のリリースを拾う。
2. 今期アニメ主題歌: OTOTOY などの「今期アニメ 主題歌まとめ」で OP/ED とアーティストを確認する。
3. 各曲について Amazon.co.jp で商品を探し、/dp/ASIN のページでタイトル・アーティストを確認して url にする。
   商品ページが無い場合はカードにせず、同じセクションの別の最近のリリース（商品ページあり）にする。
   確認の例: curl -A Twitterbot/1.0 https://www.amazon.co.jp/dp/ASIN （<title> にタイトルとアーティストが出る）
4. DJ機材: Amazon の商品ページの画像（m.media-amazon.com/images/I/... を _AC_SL200_.jpg にしたもの）を使う。
5. checkedAt を更新日にして、コミット・デプロイする。
