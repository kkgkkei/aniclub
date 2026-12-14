# 関連グッズ（TOP・イベントページ）の更新方法

データ: src/lib/related-goods.json（checkedAt = 確認日）
表示: src/components/related-goods.tsx

- TOP の「関連グッズ」に、Vの新曲 / 今期アニメ主題歌 / ボカロ / DJ機材 の商品カード（ジャケット・商品画像つき）を横スクロールで表示し、最後にカテゴリ検索のリンクを並べる。
- イベントページでは、タグ・タイトルから ボカロ → vocaloid、VTuber → vtuber、それ以外のアニソン系 → anime のセクションを小さく表示する。
- リンクは withAmazonTag で管理画面の Amazon アソシエイトタグが付く。価格は載せない。

## 更新手順

1. Vの新曲: iTunes Search API で確認する。
   curl "https://itunes.apple.com/search?term=ホロライブ&country=jp&media=music&entity=album"
   アーティスト名（星街すいせい、不破湊 など）でも検索し、直近1〜2か月のリリースと配信予定を拾う。artworkUrl100 の 100x100bb を 200x200bb にすると 200px の画像になる。
2. 今期アニメ主題歌: OTOTOY などの「今期アニメ 主題歌まとめ」で OP/ED とアーティストを確認し、iTunes でジャケットを取る。
3. Amazon の商品ページ（amazon.co.jp/dp/ASIN）が見つかればそれを url にする。見つからない配信曲は Amazon の検索 URL（https://www.amazon.co.jp/s?k=...）にする。ASIN は商品ページでタイトル・アーティストを確認したものだけを使う。
4. DJ機材: Amazon の商品ページの画像（m.media-amazon.com/images/I/... を _AC_SL200_.jpg にしたもの）を使う。
5. checkedAt を更新日にして、コミット・デプロイする。
