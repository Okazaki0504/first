"""日本語専用の男性の声（Style-Bert-VITS2・JVNVコーパスの M2。CC BY-SA 4.0 なので概要欄に出典を書く）。
timing.json の文ごとの長さに合わせて読み、低めに整える。
使い方: python voice_sbv2.py <モデルの場所> <timing.json> <出力.wav> [行数] [低さ 0.84]"""
import json, sys, wave
from pathlib import Path
import numpy as np, torch
from style_bert_vits2.constants import Languages
from style_bert_vits2.nlp import bert_models
from style_bert_vits2.tts_model import TTSModel
sys.path.insert(0, str(Path(__file__).parent))
from script import LINES
torch.set_num_threads(4); D = Path(sys.argv[1]); rows = json.load(open(sys.argv[2])); n = int(sys.argv[4]) if len(sys.argv) > 4 else len(LINES); low = float(sys.argv[5]) if len(sys.argv) > 5 else .84
bert_models.load_model(Languages.JP, str(D / "bert")).float(); bert_models.load_tokenizer(Languages.JP, str(D / "bert"))
m = TTSModel(model_path=D / "M2/m.safetensors", config_path=D / "M2/config.json", style_vec_path=D / "M2/style_vectors.npy", device="cpu")
sents, cur = [], None
for r, l in list(zip(rows, LINES))[:n]:
    cur = [cur[0] + l[2], cur[1], r["t1"]] if cur else [l[2], r["t0"], r["t1"]]
    if l[2].endswith("。"): sents.append(cur); cur = None
def say(text, length):
    torch.manual_seed(3); sr, a = m.infer(text=text, language=Languages.JP, sdp_ratio=.2, noise=.5, noise_w=.6, length=length, style="Neutral", intonation_scale=.88)
    a = np.asarray(a, np.float32); a = a / 32768 if np.abs(a).max() > 2 else a
    a = np.interp(np.arange(0, len(a) - 1, low), np.arange(len(a)), a)          # 全体を低く（長さは length で戻す）
    e = np.where(np.abs(a) > .012)[0]; return sr, a[max(0, e[0] - 400): e[-1] + 1800]
out = None
for text, t0, t1 in sents:
    L, goal = .8, t1 - t0 + .04
    for _ in range(4):
        sr, a = say(text, L); d = len(a) / sr
        if abs(d - goal) < .05: break
        L *= goal / d
    if out is None: out = np.zeros(int((sents[-1][2] + 1) * sr))
    p = int(t0 * sr); a = a / np.sqrt((a ** 2).mean()) * .14; out[p:p + len(a)] += a[: len(out) - p]; print(f"{t0:.2f} {d:.2f}/{goal:.2f} L={L:.2f} {text}")
out = np.tanh(out * 1.3); out = out / np.abs(out).max() * .9
w = wave.open(sys.argv[3], "wb"); w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes((out * 32767).astype(np.int16).tobytes())
