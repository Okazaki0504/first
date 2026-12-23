"""日本語の読み上げ（Kokoro-82M・Apache 2.0・ONNX）。
モデルは huggingface.co/onnx-community/Kokoro-82M-v1.0-ONNX の onnx/model.onnx と voices/*.bin と tokenizer.json。
読みの変換は misaki 0.9.4 の ja.py（pyopenjtalk 版）を使う。環境変数 KOKORO（モデルの場所）、MISAKI（展開した場所）。"""
import json, os, pathlib, sys
import numpy as np
import onnxruntime as ort

K = pathlib.Path(os.environ["KOKORO"])
sys.path.insert(0, os.environ["MISAKI"])
from misaki.ja import JAG2P  # noqa: E402

_g2p = JAG2P(version="pyopenjtalk")
_vocab = json.loads((K / "tokenizer.json").read_text())["model"]["vocab"]
_sess = ort.InferenceSession(str(K / "model.onnx"))
RATE = 24000
# このモデルの文字表にない記号（ぴゃ・びゃ・ぎゃ などの子音）を、ある記号の組に置きかえる
_ALT = {'ᶈ': 'pj', 'ᶀ': 'bj', 'ᶃ': 'ɡj', 'ᶄ': 'kj', 'ᶆ': 'mj', 'ᶉ': 'ɾj', 'ᶇ': 'ɲ', 'g': 'ɡ', 'r': 'ɾ'}


def speak(text, voice="jf_alpha", speed=1.0):
    ps, _ = _g2p(text)
    ps = ps[: len(ps) // 2]  # 後ろ半分は高低の記号（このモデルでは使わない）
    for a, b in _ALT.items():
        if a not in _vocab:
            ps = ps.replace(a, b)
    lost = {c for c in ps if c not in _vocab}
    assert not lost, f'読めない記号: {lost}（{text}）'
    ids = [_vocab[c] for c in ps]
    st = np.fromfile(K / f"{voice}.bin", np.float32).reshape(-1, 1, 256)[len(ids)]
    names = [i.name for i in _sess.get_inputs()]
    out = _sess.run(None, dict(zip(names, [np.array([[0, *ids, 0]], np.int64), st, np.array([speed], np.float32)])))[0]
    x = out.reshape(-1)
    loud = np.where(np.abs(x) > 0.01)[0]
    return x[max(0, loud[0] - 480): loud[-1] + 1200], ps
