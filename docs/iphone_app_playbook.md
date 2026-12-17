# iPhoneだけでアプリを作って売る：実践手順メモ（次のアプリ用）

「中小企業診断士 学習アプリ」（2026年11月）で実際に通った手順と、つまずいた点の解決法。次のアプリはこの順で進める。

## 0. 前提・道具
- 作業はすべてiPhone。GitHubは公式アプリ、Apple/Codemagicの設定はSafari（「ぁあ」→「デスクトップ用Webサイトを表示」で操作しやすい）
- 開発：Claude Code（クラウド）→ GitHub → Codemagic（クラウドのMacでビルド）→ TestFlight → App Store
- 技術：Flutter（Web版をクラウド上で見た目確認できるため手戻りが少ない）

## 1. 要件を固める（1〜2日）
- 質問は選択肢形式で反復。決まったことは `docs/requirements.md` に追記
- 先にHTMLのモック（Artifact）で画面と演出を確認してから本実装
- 中身（問題など）は `content/*.py` を原本にし、スクリプトでアプリ用JSONと検証シートPDFを生成

## 2. Apple側の準備（Safari）
1. Apple Developer Program 登録（審査待ちの間に開発を進める）
2. Bundle ID登録：developer.apple.com → Identifiers → ＋ → App IDs → App
3. App Store Connect に新規App登録（名前は重複不可。後から変更可）
4. App Store Connect APIキー：ユーザとアクセス → 統合 → App Store Connect API → チームキー → App Manager。.p8は1回しかDLできない。チャットに貼らない

## 3. Codemagicの設定（Safari）
- メニュー：右上「≡」→ **Settings**（旧「Teams」）
  - Integrations → Developer Portal → APIキー登録（名前は codemagic.yaml と一致させる）
  - codemagic.yaml settings → Code signing identities
    - iOS certificates → Generate certificate（Apple Distribution）
    - iOS provisioning profiles → Fetch profiles（先に developer.apple.com で App Store Connect用プロファイルを作る）
- アプリ追加：Applications → Add your first app → GitHub → リポジトリ → Flutter App
  - 追加後の画面がそのまま「アプリの画面」。codemagic.yaml タブとブランチを選べば準備完了
  - 「Switch to Workflow Editor」は押さない
- codemagic.yaml の要点：`working_directory: app`、`ios_signing`、`flutter:` は固定バージョン、`--build-number=$BUILD_NUMBER`
- `submit_to_testflight: false`（内部テストに審査は不要。true だと外部テスト情報未入力で赤くなる）

## 4. TestFlight（自分のiPhoneで確認）
- App Store Connect のスマホ表示では、上部タブは右上「配信 >」の中にある（→ TestFlight）
- TestFlight画面の青い枠の「グループを作成」→ **内部テスト**（自動配信オン）→ テスターに自分を追加
- TestFlightアプリからインストール。修正は Codemagic の Start new build だけで更新される

## 5. 販売の手続き（Safari・App Store Connect）
- ビジネス → 契約：有料アプリ契約の「表示」は**国一覧を見るだけ**。同意ボタンはデスクトップ表示で探す
- 銀行口座：銀行コード・支店コードで検索
- 税務：W-8BEN（Part II：日本・Article 12・0%・Income from the sale of applications）、続けて Apple の「U.S. Certificate of Foreign Status」（宣言にチェック、Title は Individual）
- Small Business Program（手数料15%）：有料契約が有効になってから申請。関連アカウントの質問は個人なら全部 No

## 6. 申請（App Store Connect）
- 価格および配信状況：価格、配信国（最初は日本のみ→EUの取引業者手続き不要）
- App情報：サブタイトル・カテゴリ・コンテンツ配信権・年齢制限
- Appのプライバシー：ポリシーURL、「データを収集しない」→ 公開
- バージョンページ
  - 「ヘッダ」「検索結果」の画像は**任意の横長宣伝画像**（スクリーンショットではない）
  - スクリーンショットは「アセットライブラリ」＋ →「アプリプレビューとスクリーンショットをアップロード」。バージョンページでは**大型ディスプレイ（6.9インチ）タブ**に切り替えて確認（初期表示は中型タブ）
  - バージョン欄はビルドのバージョン（例 1.0.0）と一致させる
  - App Review情報：ログイン不要ならサインインのチェックを外す。電話は +81 で先頭0を取る
  - リリースは「手動」にしておく
- ビルドは番号がいちばん大きいもの（最新）を選ぶ
- 最後に「審査用に追加」→「審査へ提出」
- **2026-12時点の新しい画面（アップデート時に遭遇）**
  - スクリーンショットはバージョンページに無く、「アセットライブラリ」（メニュー → 成長とマーケティング）に上げてから、版の「メディアマネージャー」で使う画像を選ぶ。公開中の版で使っている画像は削除不可・アーカイブもしない
  - メディアマネージャーは見出し下の「iPhone >」「iMessageアプリ >」で切り替わる。**iMessageアプリ側に入れても数に入らない**ので「iPhone」を確認
  - 必須は「中型ディスプレイ（6.1/6.3インチ・1206×2622）」。大型（6.9インチ）は任意
  - 画像を入れても「中型ディスプレイ用のスクリーンショットが必要」の赤字が消えないときは、Safariの「≡」→「**デスクトップ用Webサイトを表示**」に切り替えてから「審査用に追加」すると提出できた
- **初回申請で Guideline 2.1 Information Needed が来やすい**。最初から次を用意しておく
  - 審査メモ（英語）：①実機の画面録画を添付した旨 ②目的・対象・解決する課題 ③使い方（ログインの有無） ④外部サービスの有無 ⑤地域差 ⑥規制業種・第三者の権利物の有無（テンプレート：`docs/app_review_notes.md`）
  - 実機の画面録画（最新iOS、**アプリの起動から**主な流れを2〜3分）を「添付ファイル」に入れる
  - 再提出はバージョンページ上部の「審査内容を更新」。返信欄は出ないこともあるが、メモと添付があれば足りる

## 7. 公開用ページ
- プライバシーポリシー／サポートは、アプリ本体を非公開のまま、別の公開リポジトリ（GitHub Pages）で公開
- Pagesの設定はGitHubアプリにないので、リポジトリの「⋯」→「ブラウザで開く」→ Settings → Pages

## 8. ストア素材
- スクリーンショット 1320×2868（6.9インチ）。**2026-12の画面変更で「中型ディスプレイ（6.1インチ・1206×2622）」が必須に**なった。6.9インチ版を縮小して両方用意する（docs/screenshots/6.1inch/）。差し替えは版の「メディアマネージャー」で行い、公開中の版の画像は削除・アーカイブしない。1枚目に一番派手な画面＋安心バッジ（広告なし・登録不要など）
- キャプションは機能名より「使う人の得」
- Flutter Web は描画が遅く演出が撮れないので、Web版だけ `?slowfx=1` で timeDilation を上げて撮影
- 例のデータは撮影日の日付に合わせる（日付が変わるとクエスト等がリセットされる）

## 9. 環境の注意（Claude側）
- Flutter SDK はクラウド環境のセットアップスクリプトで自動導入する（storage.googleapis.com から。新しいアプリでも最初に環境を作る）
- 確認用の道具（Web配信・画面操作・撮影）はスクラッチではなくリポジトリの `tools/` に置く（チャットが変わると消えるため）
- TestFlight の前に受入テスト（`docs/acceptance_checklist.md`）。利用者の種類ごとに通しで操作する
- Web確認は `flutter build web --release --no-web-resources-cdn`（CanvasKit のCDNに届かない）
- docs.codemagic.io・github.io は環境から見られないことがある → GitHub上の公式サンプルを参照
- 長いスクリプトはファイルに書いてから実行（複雑な一行コマンドは安全チェックで止まることがある）

## 10. 集客（無料）
- YouTubeショート：アプリの実画面で「一問一答」動画を自動生成（`content/capture_shorts.js` で撮影 → `content/make_shorts.py` で合成）。投稿キットは `docs/youtube/upload_kit.md`
- ショートの概要欄・コメントのリンクは押せないことがあるので、動画の最後は「App Storeで検索」と案内する
