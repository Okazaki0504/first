# 確認用の道具（Claude用）

| ファイル | 役割 |
|---|---|
| `serve.sh` | Web版をビルドして `http://localhost:8765` で配信（`--no-build` で配信だけ）。サーバーはバックグラウンド作業の終了で止まるので、つながらなければ再実行 |
| `drive.js` | 受入テスト。390×844で起動し、セーブデータを入れて操作・撮影 → `tools/out/` |
| `cap.js` | ストア用の生画面。440×956・倍率3、途中まで進めたセーブデータ入り → `tools/out/` |

操作JSON：`["c",x,y,待ちms]` クリック／`["w",ms]` 待つ／`["t","文字"]` 入力（cap.jsのみ）／`["scroll",dy]`／`["s","名前"]` 撮影。

- セーブデータは `localStorage['flutter.save_v1'] = JSON.stringify(JSON.stringify(save))`。キーは `app/lib/state/game_state.dart` の toJson を参照
- 問題の並びは実行ごとに変わることがある。クリック前に一度撮って位置を確かめる
- ストア画像の合成：`python3 content/make_screenshots.py tools/out`（6.9インチ）→ 6.1インチ（1206×2622）は縮小して `docs/screenshots/6.1inch/`
- 出力先は `OUT=...` で変更可。`tools/out/` はコミットしない

## 宣伝ショート動画（第2弾「10%値下げの罠」）

| ファイル | 役割 |
|---|---|
| `capture_short.js` / `capture_tower.js` | アプリの実画面と会心の一撃の連続コマを撮る（`serve.sh` のあと、`node tools/capture_short.js <撮影フォルダ>`） |
| `short/script.py` | 台本（読み上げ文と間） |
| `short/tts.py` | 日本語の読み上げ（Kokoro。必要なファイルは冒頭の説明を参照） |
| `short/scenes.py` | 各場面の絵。絵コンテも動画もここから描く |
