# プロジェクトメモ

## ユーザーとのやり取り
- 回答・説明・報告はすべて日本語で書くこと。
- ユーザーはiPhoneのみで作業し、GitHubはiPhoneの「GitHub」公式アプリを使っている。手順はアプリ版前提で書き、アプリでできない操作（リポジトリのSettingsなど）だけ、アプリからブラウザで開く方法を示す。
- 質問するときは必ず選択肢形式（AskUserQuestion）で出すこと。自由記述での質問の羅列は避ける。
- 要件は質問を反復して段階的に具体化する。確定した要件は docs/requirements.md に追記する。
- リソース節約のため、仕様変更はまずモック（mock/index.html → Artifact）で確認してから本実装する。

## 開発メモ
- Flutterアプリは `app/`。Flutter 3.47.9（codemagic.yaml と揃える）。クラウド環境「shindan-quest」のセットアップで `/root/sdk/flutter/bin` に自動導入される（`export PATH=/root/sdk/flutter/bin:$PATH`）。無ければ同じ版を storage.googleapis.com から入れる。版を上げるときは codemagic.yaml と環境のセットアップスクリプトも揃える
- 確認コマンド: `cd app && flutter analyze && flutter test`
- Web版で見た目を確認: `tools/serve.sh`（`flutter build web --release --no-web-resources-cdn` ＋ localhost:8765 で配信）。画面操作・撮影は `tools/drive.js`、ストア用は `tools/cap.js`（`tools/README.md`）
- 一問一答データ: `content/<科目>_questions.py` → `python3 content/build.py <科目>` で `app/assets/questions/<科目>.json` と検証シートPDFを生成
- v2.0のヒント・単語帳: `content/<科目>_hints.py`・`<科目>_words.py` → `python3 content/build_v2.py`（全科目。`--pdf` で `docs/要確認シート_単語帳.pdf`）
- ゲーム素材（ドット絵・ワールドマップ・会話）: モックから `NODE_PATH=$(npm root -g) node content/export_game.js` で `app/assets/game/` に書き出す
- アイコン: v1.0は `python3 content/make_icon.py B --install`、v2.0は `G --install`（金の盾・大きな「診」・交差した剣）
- Bundle ID: com.okazaki0504.shindanquest ／ Codemagic のAPIキー名: codemagic_asc ／ ワークフロー: ios-testflight
- サポート／プライバシーページ: 原本は `docs/site/`。公開は別リポジトリ `okazaki0504/shindan-support`（main・GitHub Pages）。原本を直したら同じファイルをそちらにもコピーして push する

## 現在の状況（2026-12-24 更新）
- **App Store で v2.0.0 を公開中**（価格980円・日本のみ）。これまでの経緯は `docs/history.md`
- 次の版：Game Center ランキング3種＋Apple Watch 単語帳（要件は `docs/requirements.md` 末尾に確定済み）。オーナーの合図でモックから着手
- 宣伝用ショート動画「湾岸タワマンの買い方」が完成（`docs/youtube/short_tower.mp4`、投稿文は `docs/youtube/upload_kit.md` 末尾、作り方は `tools/README.md`）。オーナーの投稿待ち
- 作業前に `docs/iphone_app_playbook.md` を読む（申請・Codemagic・ストア素材のつまずきと解決法）

## 進め方のルール（v2.0 の振り返りで追加）
- **受入テスト**：TestFlight をオーナーに頼む前に、`docs/acceptance_checklist.md` を全部実施し、結果を表で報告する。新しい不具合が出たら同ファイルの再発確認表に足す
- **ゲームの方針**：成長の段階・報酬・バッジの条件など、遊んで知る楽しみはネタバレしない。「次の称号まであと○%」など励みになる進み具合は出す。迷ったら選択肢で確認
- **貼り付ける文章**（ストア文言・審査メモ等）は、チャットにコードの枠で1欄ずつ出す（右上のコピーで全文を写せる）。GitHub のファイルを開かせない
- **App Store Connect**：画面がよく変わる。初めての画面・「新規」の機能は、手順を出す前にスクショをもらう。Safari は最初から「デスクトップ用Webサイトを表示」で操作してもらう（iPhone表示では提出エラーが消えないことがあった）
- **工程の区切り**：要件とモック／実装と受入テスト／TestFlight／申請 の区切りで CLAUDE.md の「現在の状況」を更新する（別チャットで続きから始められるように）。経緯は `docs/history.md` に足し、ここは3行程度に保つ

## 進め方のコツ（このユーザーとの作業で効いたこと）
- 手順は「手が動くレベル」で、ボタン名・入力値を表にして示す。画面の表記は変わりやすいので「AまたはB」で書き、迷ったらスクリーンショットを送ってもらう
- 送られたスクリーンショットに住所などの個人情報が写っていたら、次から隠すよう一言添える
- 秘密情報（APIキー・.p8・口座番号）はチャットに貼らせない
