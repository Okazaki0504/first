"""効果音と曲（すべて自作の合成音）。使い方: python3 sound.py <voice.wav> <出力.wav> <秒>"""
import sys, wave
import numpy as np
R = 44100
rng = np.random.default_rng(1)
def env(n, a=.003, d=.1): t = np.arange(n) / R; return np.minimum(t / a, 1) * np.exp(-t / d)
def tone(f, s, d=.12, h=(1, .35, .12)): t = np.arange(int(s * R)) / R; return sum(a * np.sin(2 * np.pi * f * (i + 1) * t) for i, a in enumerate(h)) * env(len(t), d=d)
def low(x, k): return np.convolve(x, np.ones(k) / k, "same")
def step(): n = int(.09 * R); return low(rng.normal(size=n), 30) * env(n, .002, .018) * 3 + tone(95, .09, .02, (1,)) * .5
def knock(): return tone(420, .1, .025, (1, .5, .3)) * .6 + tone(210, .1, .03, (1,)) * .5
def click(): n = int(.03 * R); return rng.normal(size=n) * env(n, .001, .005) * .5
def whoosh(s=.35): n = int(s * R); return low(rng.normal(size=n), 12) * np.sin(np.pi * np.arange(n) / n) ** 2 * 1.6
def sad(): return np.concatenate([tone(f, .2, .12, (1, .5, .3, .15)) for f in (311, 294, 277)] + [tone(261, .5, .25, (1, .5, .3, .15))]) * .55
def ding():
    x = np.zeros(R)
    for f, o in ((784, 0), (1047, .08), (1319, .16)):
        s = tone(f, .8, .3); p = int(o * R); x[p:p + len(s)] += s
    return x * .5

def cues():  # 見本の範囲（0〜11.8秒）
    c = [(0, whoosh(.9), .35)]
    c += [(1.8 + i * .165, step(), .5) for i in range(12)] + [(3.85, whoosh(.3), .3)] + [(5.35, sad(), .34)]
    c += [(6.4 + i * .165, step(), .5) for i in range(4)] + [(7.1 + i * .11, knock(), .35) for i in range(7)] + [(7.88, step(), .8)]
    c += [(7.95 + i * .165 + .02 * (i % 2), click(), .5) for i in range(7)] + [(9.6, ding(), .42)]
    return c

def bgm(sec, bpm=126):  # 軽いピチカート
    x = np.zeros(int(sec * R) + R); b = 60 / bpm / 2
    ch = [(220, 261.6, 329.6), (174.6, 220, 261.6), (196, 246.9, 293.7), (164.8, 207.7, 246.9)]
    for i in range(int(sec / b)):
        c = ch[i // 8 % 4]; p = int(i * b * R)
        def put(s, g): x[p:p + len(s)] += s[: len(x) - p] * g
        if i % 4 == 0: put(tone(c[0] / 2, .35, .14), .55)
        put(tone(c[(0, 1, 2, 1, 2, 1, 0, 2)[i % 8]] * 2, .22, .06), .22 if i % 2 else .34)
        if i % 4 == 2: put(low(rng.normal(size=int(.05 * R)), 3) * env(int(.05 * R), .001, .012), .22)
    return x[: int(sec * R)]

if __name__ == "__main__":
    vp, out, sec = sys.argv[1], sys.argv[2], float(sys.argv[3]); N = int(sec * R)
    w = wave.open(vp); v = np.frombuffer(w.readframes(w.getnframes()), np.int16) / 32768
    v = np.interp(np.arange(int(len(v) / w.getframerate() * R)) / R, np.arange(len(v)) / w.getframerate(), v)[:N]; v = np.pad(v, (0, N - len(v)))
    if len(sys.argv) > 4: v[int(float(sys.argv[4]) * R):] = 0
    fx = np.zeros(N)
    for t, s, g in cues():
        p = int(t * R); s = s[: max(0, N - p)]; fx[p:p + len(s)] += s * g
    duck = 1 - .45 * np.clip(low(np.abs(v), 6000) * 8, 0, 1)      # 声のあいだは曲を下げる
    m = v * 1.0 + fx * .5 + bgm(sec) * .17 * duck; m[-int(.25 * R):] *= np.linspace(1, 0, int(.25 * R)); m = np.tanh(m * 1.1) * .88
    o = wave.open(out, "wb"); o.setnchannels(1); o.setsampwidth(2); o.setframerate(R); o.writeframes((m * 32767).astype(np.int16).tobytes())
