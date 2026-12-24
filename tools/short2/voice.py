"""台本を1行ずつ読み上げ、voice.wav と timing.json（各行の開始・終了秒）を書き出す。
使い方: KOKORO=… MISAKI=… python3 voice.py <出力フォルダ> [速さ]"""
import json, pathlib, sys, wave
import numpy as np
sys.path[:0] = [str(pathlib.Path(__file__).parent), str(pathlib.Path(__file__).parents[1] / "short")]
from script import LINES
from tts import RATE, speak

out, speed = pathlib.Path(sys.argv[1]), float(sys.argv[2]) if len(sys.argv) > 2 else 1.2
buf, t, rows = [], 0.0, []
for scene, cap, read, gap in LINES:
    x = np.asarray(speak(read, "jm_kumo", speed)[0], np.float32)
    loud = np.where(np.abs(x) > 0.012)[0]          # 前後の無音を切って間をつめる
    x = x[max(0, loud[0] - 300): loud[-1] + 1200]
    rows.append(dict(scene=scene, cap=cap, t0=round(t, 3), t1=round(t + len(x) / RATE, 3)))
    buf += [x, np.zeros(int(gap * RATE), np.float32)]
    t += len(x) / RATE + int(gap * RATE) / RATE
a = np.concatenate(buf); a = a / np.abs(a).max() * 0.9
with wave.open(str(out / "voice.wav"), "wb") as w:
    w.setnchannels(1); w.setsampwidth(2); w.setframerate(RATE); w.writeframes((a * 32767).astype(np.int16).tobytes())
(out / "timing.json").write_text(json.dumps(rows, ensure_ascii=False, indent=0))
print(f"{t:.1f}s"); [print(r["t0"], r["t1"], r["cap"]) for r in rows]
