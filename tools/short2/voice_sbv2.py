"""日本語専用の男性の声（Style-Bert-VITS2・JVNVコーパスの M2。CC BY-SA 4.0 なので概要欄に出典を書く）。
落ち着いてハキハキ聞こえるよう、低めにして子音を立て、音量をそろえる。
使い方: python voice_sbv2.py <モデルの場所> <出力フォルダ> [長さ .81] [低さ .82] [文の数]  → voice.wav と timing.json"""
import json, sys, wave
from pathlib import Path
import numpy as np, pyworld, torch
from style_bert_vits2.constants import Languages
from style_bert_vits2.nlp import bert_models
from style_bert_vits2.nlp.japanese.g2p_utils import g2kata_tone
from style_bert_vits2.tts_model import TTSModel
sys.path.insert(0, str(Path(__file__).parent))
from script import LINES
torch.set_num_threads(4); D, O = Path(sys.argv[1]), Path(sys.argv[2]); arg = [float(v) for v in sys.argv[3:]]
L, low, cnt = (arg + [.81, .82, 99][len(arg):])
bert_models.load_model(Languages.JP, str(D / "bert")).float(); bert_models.load_tokenizer(Languages.JP, str(D / "bert"))
m = TTSModel(model_path=D / "M2/m.safetensors", config_path=D / "M2/config.json", style_vec_path=D / "M2/style_vectors.npy", device="cpu")

def clear(a, sr):
    """こもりを取り、子音のあたり（2.5〜7kHz）を持ち上げ、強弱をならす"""
    F = np.fft.rfft(a); f = np.fft.rfftfreq(len(a), 1 / sr); up = lambda c, w: 1 / (1 + np.exp(-(f - c) / w))
    g = up(75, 12) * (1 - .30 * np.exp(-((f - 320) / 160) ** 2)) * (1 + .75 * up(2500, 300) * (1 - up(8500, 700))); a = np.fft.irfft(F * g, len(a))
    n = int(.03 * sr); e = np.sqrt(np.convolve(a ** 2, np.ones(n) / n, "same")) + 1e-4; r = e.max() * .35
    return a * np.minimum((r / e) ** .38, 2.2)

def deeper(a, sr, k, q=.97):
    """声の質は残して、高さだけを k 倍に下げ、上がり下がりを少しおだやかにする"""
    a = a.astype(np.float64); f, t = pyworld.harvest(a, sr, f0_floor=70, f0_ceil=450); s = pyworld.cheaptrick(a, f, t, sr); ap = pyworld.d4c(a, f, t, sr)
    x = np.arange(s.shape[1]); s = np.array([np.interp(x / q, x, r) for r in s]).copy(order="C"); md = np.exp(np.log(f[f > 0]).mean())
    return pyworld.synthesize(np.where(f > 0, md * k * (np.maximum(f, 1) / md) ** .92, 0), s, ap, sr)

def say(text, length):
    torch.manual_seed(3); sr, a = m.infer(text=text, language=Languages.JP, sdp_ratio=.1, noise=.4, noise_w=.5, length=length, style="Neutral", intonation_scale=.92)
    a = np.asarray(a, np.float32); a = a / 32768 if np.abs(a).max() > 2 else a
    a = clear(deeper(a, sr, low), sr)
    e = np.where(np.abs(a) > .012)[0]; a = a[max(0, e[0] - 400): e[-1] + 1600]; return sr, a / np.sqrt((a ** 2).mean()) * .15

mora = lambda s: max(1, sum(c not in "ァィゥェォャュョ" for c, _ in g2kata_tone(s))) if any(c not in "。、" for c in s) else 1
rows, parts, t, grp = [], [], 0.0, []
for l in LINES:
    grp.append(l)
    if not l[2].endswith("。"): continue
    text = "".join(g[2] for g in grp); sr, a = say(text, L); d = len(a) / sr
    w = np.cumsum([0] + [mora(g[2]) for g in grp]) / sum(mora(g[2]) for g in grp); cut = [0.0]
    for k in w[1:-1]:      # 読点の無音へ寄せる
        c = int(k * len(a)); h = int(.28 * sr); n = int(.05 * sr); e = np.convolve(a ** 2, np.ones(n) / n, "same")[max(0, c - h): c + h]; cut.append((max(0, c - h) + int(np.argmin(e))) / sr)
    cut.append(d)
    rows += [dict(scene=g[0], cap=g[1], t0=round(t + cut[i], 3), t1=round(t + cut[i + 1], 3)) for i, g in enumerate(grp)]
    parts.append((t, a)); t += d + grp[-1][3]; grp = []
    if len(parts) >= cnt: break
out = np.zeros(int(t * sr) + sr)
for s, a in parts: p = int(s * sr); out[p:p + len(a)] += a
out = np.tanh(out * 1.4); out = out[: int(t * sr)] / np.abs(out).max() * .92
w = wave.open(str(O / "voice.wav"), "wb"); w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes((out * 32767).astype(np.int16).tobytes())
(O / "timing.json").write_text(json.dumps(rows, ensure_ascii=False, indent=0)); print(f"TOTAL {t:.1f}s")
for r in rows: print("ROW", r["t0"], r["t1"], r["scene"], r["cap"])
