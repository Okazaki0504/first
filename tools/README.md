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

### 作り直し版「湾岸タワマンの買い方」（`short2/`・3Dの断面模型）

| ファイル | 役割 |
|---|---|
| `short2/script.py`・`voice_sbv2.py` | 台本と、1行ごとの読み上げ・時間の書き出し（`timing.json`）。声は Style-Bert-VITS2 の JVNV モデル（CC BY-SA 4.0。概要欄に出典を書く） |
| `short2/voice_pick.py`・`data/` | 行ごとに12通り読ませ、音声認識で一番はっきり聞こえる読みを選ぶ。採用した声・時刻は `data/` に保存 |
| `short2/kit.js`・`body.js` | 質感・箱・人物の部品（three.js と anima3d。どちらも npm・MIT） |
| `short2/world.js` | 世界・演技・カメラ。`draw(秒)` で、その時刻の絵になる |
| `short2/render.js` | 連番の絵を書き出す（例 `node render.js <URL> <フォルダ> 1080 0-60.973@30 0/3`） |
| `short2/sound.py`・`compose.py` | 効果音と曲（場面の時刻は `window.marks` を JSON にして渡す）、字幕と音を重ねて mp4 にする |

配信フォルダには `s`（short2）・`nm`（node_modules）・`fonts`（app/assets/fonts）・`v3`（声と timing.json）・`game`（app/assets/game）・`cap`／`raw`（アプリの撮影画像）・`docs` を置き、`world.html` を `/s/world.js` を読む `index.html` にして使う。
