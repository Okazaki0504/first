# プロジェクトメモ

## ユーザーとのやり取り
- 回答・説明・報告はすべて日本語で書くこと。
- ユーザーはiPhoneのみで作業し、GitHubはiPhoneの「GitHub」公式アプリを使っている。手順はアプリ版前提で書き、アプリでできない操作（リポジトリのSettingsなど）だけ、アプリからブラウザで開く方法を示す。
- 質問するときは必ず選択肢形式（AskUserQuestion）で出すこと。自由記述での質問の羅列は避ける。
- 要件は質問を反復して段階的に具体化する。確定した要件は docs/requirements.md に追記する。
- リソース節約のため、仕様変更はまずモック（mock/index.html → Artifact）で確認してから本実装する。

## 開発メモ
- Flutterアプリは `app/`。Flutter 3.47.9（codemagic.yaml と揃える）。コンテナでは `/root/sdk/flutter/bin` に導入（新しいセッションでは再導入が必要）
- 確認コマンド: `cd app && flutter analyze && flutter test`
- Web版で見た目を確認: `flutter build web --release --no-web-resources-cdn`（CanvasKitのCDNに届かないため）
- 一問一答データ: `content/<科目>_questions.py` → `python3 content/build.py <科目>` で `app/assets/questions/<科目>.json` と検証シートPDFを生成
- v2.0のヒント・単語帳: `content/<科目>_hints.py`・`<科目>_words.py` → `python3 content/build_v2.py`（全科目。`--pdf` で `docs/要確認シート_単語帳.pdf`）
- ゲーム素材（ドット絵・ワールドマップ・会話）: モックから `NODE_PATH=$(npm root -g) node content/export_game.js` で `app/assets/game/` に書き出す
- アイコン: v1.0は `python3 content/make_icon.py B --install`、v2.0は `G --install`（金の盾・大きな「診」・交差した剣）
- Bundle ID: com.okazaki0504.shindanquest ／ Codemagic のAPIキー名: codemagic_asc ／ ワークフロー: ios-testflight
- サポート／プライバシーページ: 原本は `docs/site/`。公開は別リポジトリ `okazaki0504/shindan-support`（main・GitHub Pages）。原本を直したら同じファイルをそちらにもコピーして push する

## 現在の状況（2026-12-16 更新）
- バージョン1.0.0（ビルド3）を App Store の審査に提出済み。リリースは手動（承認後にオーナーが「リリース」を押す）
- 2026-11-29：Guideline 2.1 Information Needed でリジェクト → 英文の審査メモ（docs/app_review_notes.md）と実機の画面録画を添付して再提出。状態は「審査待ち」
- 2026-11-30：審査に承認され、オーナーが「このバージョンをリリース」を実行。**App Storeで公開済み（v1.0.0 ビルド3）**。次からはアップデート（v1.0.1〜）として進める
- 価格980円・配信は日本のみ。有料アプリ契約・銀行・税務は有効、Small Business Program は申請済み
- 問題1,100問は検証済み（法令・統計に依存する20問はオーナー確認済み）。リリース後の改善はアップデートで行う方針
- 2026-12-07：v2.0（2.0.0+4）の実装とコンテンツ作成が完了（ブランチ claude/shindan-learning-app-r76up9）。次はオーナーが要確認シート（単語帳167語）の確認と、TestFlightでの動作確認
- 2026-12-08：要確認シート・TestFlight とも OK。v2.0 のストア文言（docs/appstore_listing.md 冒頭）とスクリーンショット6枚（docs/screenshots/）を用意。次はオーナーが App Store Connect でバージョン2.0.0を作成して審査へ提出
- 2026-12-10：v2.0.0（ビルド7）を審査へ提出済み（リリースは手動）。承認後にオーナーが「このバージョンをリリース」を押す。次の版の要件（Game Centerランキング3種・Apple Watch単語帳）は docs/requirements.md に確定済み。モック作りは v2.0 の公開後に始める
- 2026-12-16：**v2.0.0 が App Store で公開済み**。次の版（ランキング・Apple Watch）は、レビューや不具合報告の様子を見てからモックに着手（オーナーの合図待ち）
- 次のアプリや次の版の進め方・つまずいた点の解決法は `docs/iphone_app_playbook.md` にまとめた。作業前に必ず読むこと

## 進め方のコツ（このユーザーとの作業で効いたこと）
- 手順は「手が動くレベル」で、ボタン名・入力値を表にして示す。画面の表記は変わりやすいので「AまたはB」で書き、迷ったらスクリーンショットを送ってもらう
- 送られたスクリーンショットに住所などの個人情報が写っていたら、次から隠すよう一言添える
- 秘密情報（APIキー・.p8・口座番号）はチャットに貼らせない
