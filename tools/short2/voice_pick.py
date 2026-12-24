"""聞き取りやすい読みを選んで声を組み直す（行の時刻は timing.json のまま。長さだけ合わせるので絵は描き直さない）。
1) 候補を作る: <声の環境のpython> voice_pick.py make <モデルの場所> <timing.json> <作業フォルダ>
2) 書き起こす: python3 voice_pick.py hear <whisperの場所> <作業フォルダ>
3) 選んで組む: <声の環境のpython> voice_pick.py join <timing.json> <作業フォルダ> <出力.wav>"""
import json, sys, wave, difflib, glob
from pathlib import Path
import numpy as np
sys.path.insert(0, str(Path(__file__).parent))
from script import LINES
SEEDS = range(3, 7); LEN = (.81, .92, 1.04)
def groups(rows):
    g, o = [], []
    for l, r in zip(LINES, rows):
        g.append((l, r))
        if l[2].endswith("。"): o.append(g); g = []
    return o
def save(p, a, sr): w = wave.open(str(p), "wb"); w.setnchannels(1); w.setsampwidth(2); w.setframerate(sr); w.writeframes((np.clip(a, -1, 1) * 32767).astype(np.int16).tobytes()); w.close()
def load(p): w = wave.open(str(p)); return w.getframerate(), np.frombuffer(w.readframes(w.getnframes()), np.int16) / 32768

def make(D, tj, W):
    import pyworld, torch
    from style_bert_vits2.constants import Languages
    from style_bert_vits2.nlp import bert_models
    from style_bert_vits2.tts_model import TTSModel
    torch.set_num_threads(3); D = Path(D); bert_models.load_model(Languages.JP, str(D / "bert")).float(); bert_models.load_tokenizer(Languages.JP, str(D / "bert"))
    m = TTSModel(model_path=D / "M2/m.safetensors", config_path=D / "M2/config.json", style_vec_path=D / "M2/style_vectors.npy", device="cpu")
    def clear(a, sr):
        F = np.fft.rfft(a); f = np.fft.rfftfreq(len(a), 1 / sr); up = lambda c, w: 1 / (1 + np.exp(-(f - c) / w)); g = up(75, 12) * (1 - .30 * np.exp(-((f - 320) / 160) ** 2)) * (1 + .75 * up(2500, 300) * (1 - up(8500, 700))); a = np.fft.irfft(F * g, len(a))
        n = int(.03 * sr); e = np.sqrt(np.convolve(a ** 2, np.ones(n) / n, "same")) + 1e-4; r = e.max() * .35; return a * np.minimum((r / e) ** .38, 2.2)
    def shape(a, sr, src, dst, k=.82, q=.97):       # 高さを下げ、区切りごとに src→dst の時刻へ伸び縮みさせる
        a = a.astype(np.float64); f, t = pyworld.harvest(a, sr, f0_floor=70, f0_ceil=450); s = pyworld.cheaptrick(a, f, t, sr); ap = pyworld.d4c(a, f, t, sr); x = np.arange(s.shape[1]); s = np.array([np.interp(x / q, x, r) for r in s]); md = np.exp(np.log(f[f > 0]).mean())
        f = np.where(f > 0, md * k * (np.maximum(f, 1) / md) ** .92, 0); i = np.clip(np.round(np.interp(np.arange(0, dst[-1], .005), dst, src) / .005).astype(int), 0, len(f) - 1); return pyworld.synthesize(f[i].copy(), s[i].copy(order="C"), ap[i].copy(order="C"), sr)
    for gi, g in enumerate(groups(json.load(open(tj)))):
        text = "".join(l[2] for l, _ in g); b = g[0][1]["t0"]; dst = [0] + [r["t1"] - b for _, r in g]
        for L in LEN:
            for sd in SEEDS:
                torch.manual_seed(sd); sr, a = m.infer(text=text, language=Languages.JP, sdp_ratio=.1, noise=.4, noise_w=.5, length=L, style="Neutral", intonation_scale=.92); a = np.asarray(a, np.float32); a = a / 32768 if np.abs(a).max() > 2 else a
                e = np.where(np.abs(a) > .012 * np.abs(a).max() / .5)[0]; a = a[max(0, e[0] - 400): e[-1] + 1600]; d = len(a) / sr; src = [0.0]
                for k in np.array(dst[1:-1]) / dst[-1]:
                    c, h, n = int(k * len(a)), int(.28 * sr), int(.05 * sr); src.append((max(0, c - h) + int(np.argmin(np.convolve(a ** 2, np.ones(n) / n, "same")[max(0, c - h): c + h]))) / sr)
                y = clear(shape(a, sr, src + [d], dst), sr); save(Path(W) / f"{gi:02d}_{L}_{sd}.wav", y / np.sqrt((y ** 2).mean()) * .15, sr)
        print(gi, text, flush=True)

def hear(M, W):
    import subprocess
    from faster_whisper import WhisperModel
    m = WhisperModel(M, compute_type="int8", cpu_threads=4); o = {}
    for f in sorted(glob.glob(W + "/??_*.wav")):
        a = np.frombuffer(subprocess.run(["ffmpeg", "-loglevel", "error", "-i", f, "-af", "adelay=400,apad=pad_dur=0.4", "-ar", "16000", "-ac", "1", "-f", "f32le", "-"], capture_output=True).stdout, np.float32); s = list(m.transcribe(a, language="ja", beam_size=2, temperature=0)[0]); o[Path(f).stem] = ["".join(x.text for x in s), float(np.mean([x.avg_logprob for x in s])) if s else -9]
    json.dump(o, open(W + "/hear.json", "w"), ensure_ascii=False)

def join(tj, W, out):
    import pyopenjtalk; kana = lambda s: "".join(c for c in pyopenjtalk.g2p(s, kana=True) if c not in "、。 ’'!？?！").replace("ー", ""); H = json.load(open(W + "/hear.json")); rows = json.load(open(tj)); y = None
    for gi, g in enumerate(groups(rows)):
        want = kana("".join(l[2] for l, _ in g)); c = sorted(((difflib.SequenceMatcher(None, want, kana(t)).ratio() + .08 * p + (.02 if k.endswith("_0.81_3") else 0), k, t) for k, (t, p) in H.items() if k.startswith(f"{gi:02d}_")), reverse=True); old = next(x for x in c if x[1].endswith("_0.81_3")); print(f"{old[0]:.2f} → {c[0][0]:.2f} {c[0][1]}  {old[2]} → {c[0][2]}")
        sr, a = load(f"{W}/{c[0][1]}.wav"); y = np.zeros(int((rows[-1]["t1"] + 1.1) * sr) + sr) if y is None else y; p = int(g[0][1]["t0"] * sr); y[p: p + len(a)] += a
    y = np.tanh(y * 1.4); save(out, y[: int((rows[-1]["t1"] + 1.1) * sr)] / np.abs(y).max() * .92, sr)
{"make": make, "hear": hear, "join": join}[sys.argv[1]](*sys.argv[2:])
