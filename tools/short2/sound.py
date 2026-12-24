"""曲と効果音（すべて自作の合成音）を、声に重ねて1本にする。
使い方: python3 sound.py <voice.wav> <marks.json> <出力.wav>   marks.json は world.js の window.marks"""
import json, sys, wave
import numpy as np
R = 44100; rng = np.random.default_rng(1)
low = lambda x, k: np.convolve(x, np.ones(k) / k, "same")
def env(n, a=.003, d=.1): t = np.arange(n) / R; return np.minimum(t / a, 1) * np.exp(-t / d)
def tone(f, s, d=.12, h=(1, .35, .12), a=.003): t = np.arange(int(s * R)) / R; return sum(g * np.sin(2 * np.pi * f * (i + 1) * t) for i, g in enumerate(h)) * env(len(t), a, d)
def square(f, s, d=.12, duty=.25): t = np.arange(int(s * R)) / R; return low(np.where((t * f) % 1 < duty, 1., -1.), 5) * env(len(t), .002, d) * .5
def noise(s, k, d): n = int(s * R); return low(rng.normal(size=n), k) * env(n, .001, d) * k ** .5
def sweep(f0, f1, s, d=.2): n = int(s * R); f = np.linspace(f0, f1, n); return np.sin(2 * np.pi * np.cumsum(f) / R) * env(n, .002, d)
def mix(*p): n = max(int(o * R) + len(x) for o, x in p); y = np.zeros(n); [y.__setitem__(slice(int(o * R), int(o * R) + len(x)), y[int(o * R): int(o * R) + len(x)] + x) for o, x in p]; return y
step = lambda: noise(.08, 26, .016) * .6 + tone(95, .08, .02, (1,)) * .5
knock = lambda: tone(420, .1, .025, (1, .5, .3)) * .6 + tone(210, .1, .03, (1,)) * .5
click = lambda: noise(.03, 1, .004) * .35
whoosh = lambda s=.35: low(rng.normal(size=int(s * R)), 12) * np.sin(np.pi * np.linspace(0, 1, int(s * R))) ** 2 * 1.8
sad = lambda: mix(*[(i * .19, tone(f, .5 if i == 3 else .2, .25 if i == 3 else .12, (1, .5, .3, .15))) for i, f in enumerate((311, 294, 277, 261))]) * .55
chime = lambda fs, g=.08, d=.3: mix(*[(i * g, tone(f, .8, d)) for i, f in enumerate(fs)]) * .5
thud = lambda: mix((0, sweep(150, 45, .3, .09) * 1.2), (0, noise(.12, 40, .03) * .5))
hit = lambda: mix((0, noise(.25, 3, .05) * .8), (0, sweep(900, 120, .22, .07)), (.03, square(1568, .1, .05)), (.1, square(2093, .25, .1))) * .7
fan = lambda fs: mix(*[(o, square(f, d, d * .8) + tone(f / 2, d, d * .8) * .5) for f, o, d in fs]) * .5
blip = lambda f=880: square(f, .08, .03) * .7
def cues(m):
    T, c = m["T0"], [(0, whoosh(.8), .35)]
    run = lambda a, b, g=.42: [(a + i * .165, step(), g) for i in range(max(1, int((b - a) / .165)))]
    lad = lambda a, b: [(a + i * .10, knock(), .3) for i in range(max(1, int((b - a) / .10)))]
    c += run(m["tw"] - .3, m["tw"] + 1.5) + [(m["tw"] + 1.6, whoosh(.3), .35), (m["bo"] + .45, sad(), .36)] + run(m["rm"] - .1, m["rm"] + .5) + lad(m["rm"] + .55, m["rm"] + 1.3)
    c += [(m["rm"] + 1.42 + i * .165 + .02 * (i % 2), click(), .5) for i in range(7)] + [(m["sr"] - .1, chime((784, 1047, 1319)), .42), (m["sr"] + 3.16, thud(), .75), (m["sr"] + 3.25, chime((1047, 1319, 1568), .06), .34)]
    c += [(T["books"] + .55 + i * .26, thud(), .5) for i in range(7)] + [(T["bury"] + .5 + i * .07, thud(), .30) for i in range(18)] + [(T["rpg"] - .3, noise(.35, 60, .1), .7), (T["rpg"] - .2, sweep(900, 180, .75, .5), .22)]
    c += [(m["land"], thud(), .8), (m["land"] + .1, chime((523, 659, 784, 1047, 1319, 1568), .06), .42), (m["land"] + .4, whoosh(.3), .3)] + run(T["battle"] - .2, T["battle"] + .3) + [(T["battle"] - .4, fan([(392, 0, .1), (415, .1, .1), (440, .2, .3)]), .26)]
    c += [(m["TH"] - .38, blip(988), .4), (m["TH"] - .22, whoosh(.28), .55), (m["TH"], hit(), .85), (T["is1"] + .75, sweep(700, 60, .5, .25), .4), (T["is1"] + .95, fan([(523, 0, .1), (659, .1, .1), (784, .2, .1), (1047, .3, .35)]), .28)]
    c += run(T["zukan"], T["zukan"] + .9) + [(T["zukan"] + .6 + i * .27, whoosh(.2), .2) for i in range(8)] + [(T["zukan"] + 1.08 + i * .27, blip(660 + i * 60), .32) for i in range(8)] + [(T["forget"] + .1, sweep(620, 210, 1.5, .8), .22), (T["forget"] + .1, whoosh(1.5), .32)]
    c += run(T["rev"] - .1, T["rev"] + .55)
    for i, s in enumerate(m["slashes"]): c += [(s - .72, fan([(196, 0, .08), (185, .08, .16)]), .26), (s - .14, whoosh(.2), .5), (s, hit(), .55 + .08 * i)]
    for a, b, *_ in m["clim"]: c += lad(a + .16, b - .14)
    k = m["C3"][1]; c += [(k + .35, chime((659, 880, 1175)), .36), (k + .85, chime((880, 1175, 1568, 2093)), .42), (T["pass"] + .1, whoosh(.8), .45), (T["pass"] + 1.05, thud(), .5), (T["pass"] + 1.2, fan([(523, 0, .12), (523, .13, .12), (523, .26, .12), (698, .4, .5)]), .34)]
    c += [(T["pass"] + 1.3 + i * .075 + rng.random() * .03, noise(.04, 2, .008), .16) for i in range(16)] + run(m["NS"] - .25, m["NS"] + .7) + [(m["NS"] + 1.0, blip(784), .3), (m["NS"] + 1.15, blip(1047), .3)]
    c += run(m["EL"][0] - .45, m["EL"][0] + .1) + [(m["EL"][0] + .12, sweep(180, 520, 1.1, 1.5), .10), (m["EL"][1], tone(1319, .9, .4), .3), (m["EL"][1] + .75, fan([(659, 0, .13), (784, .14, .13), (1047, .28, .13), (1319, .42, .6)]), .34), (T["buy"] + .05, mix((0, noise(.1, 30, .03)), (0, thud())), .8), (T["buy"] + .75, whoosh(.8), .4)]
    P = m["P"]; c += [(P[k] - .02, whoosh(.25), .35) for k in "bcdef"] + [(P["b"] + 1.18, hit(), .5), (P["d"] + .12, chime((784, 1047, 1568)), .34)] + [(P["e"] + .12 + i * .3, blip(784 + i * 180), .42) for i in range(3)] + [(P["f"] + .1, chime((1047, 1319, 1568)), .34)]
    return c

def bgm(sec, m, bpm=116):
    """柔らかい低音と木琴の曲。RPGの世界では同じ進行をゲーム機の音で鳴らし、最後は明るく厚くする"""
    x = np.zeros(int(sec * R) + 2 * R); b = 60 / bpm / 2; T = m["T0"]
    N = lambda k: 220 * 2 ** (k / 12)                                 # 0 = ラ
    pro = [(0, 3, 7), (-4, 0, 3), (3, 7, 10), (-2, 2, 5)]             # Am F C G
    mel = [[12, None, 15, 12, None, 10, 7, None], [8, None, 12, 8, None, 7, 3, None], [10, None, 15, 10, None, 7, 10, 12], [14, None, 10, 14, None, 17, 14, None]]
    def put(p, s, g): x[p: p + len(s)] += s * g
    for i in range(int(sec / b)):
        t = i * b; p = int(t * R); bar = i // 8 % 4; k = i % 8; ch = pro[bar]; rpg = m["land"] <= t < T["pass"] + 1; end = t >= T["goal"]
        if m["bo"] + .3 < t < m["rm"] - .1: continue                    # 部長のところは曲を止めて間を作る
        if T["rpg"] - .3 < t < m["land"]: continue
        if k in (0, 3, 6): put(p, tone(N(ch[0]) / 2, .42, .2, (1, .5, .16, .05)), .85)
        if k in (2, 5): [put(p, tone(N(c), .5, .22, (1, .22, .06), .008), .17) for c in ch]
        n = mel[bar][k]
        if n is not None:
            if rpg: put(p, square(N(n), .26, .13), .46); put(p, square(N(n - 12), .2, .1, .5), .16)
            else: put(p, tone(N(n), .4, .11, (1, .08, .0, .22)), .42)
            if end: put(p, tone(N(n + 12), .35, .1, (1, .1)), .16)
        if rpg or end: put(p, square(N(ch[(0, 1, 2, 1)[i % 4]] + 12), .1, .04), .13)
        if k in (0, 4): put(p, sweep(120, 45, .16, .05), .75)
        if k in (2, 6): put(p, noise(.1, 4, .03), .16)
        put(p, noise(.03, 1, .007), .035 if k % 2 else .06)
    return x[: int(sec * R)]

if __name__ == "__main__":
    m = json.load(open(sys.argv[2])); sec = m["END"]; N = int(sec * R); w = wave.open(sys.argv[1]); r = w.getframerate(); v = np.frombuffer(w.readframes(w.getnframes()), np.int16) / 32768
    v = np.interp(np.arange(int(len(v) / r * R)) / R, np.arange(len(v)) / r, v)[:N]; v = np.pad(v, (0, N - len(v))); fx = np.zeros(N)
    for t, s, g in cues(m):
        p = max(0, int(t * R)); s = s[: max(0, N - p)]; fx[p: p + len(s)] += s * g
    B = bgm(sec, m); act = np.sqrt((v[np.abs(v) > .02] ** 2).mean()); B = low(B, 3); B *= act * 10 ** (-13 / 20) / np.sqrt((B ** 2).mean())    # 声より13dB小さい曲
    duck = 1 - .28 * np.clip(low(np.abs(v), 9000) * 9, 0, 1); y = v + fx * .42 * act / .16 + B * duck
    y[-int(.35 * R):] *= np.linspace(1, 0, int(.35 * R)); y = np.tanh(y * 1.25) * .86; o = wave.open(sys.argv[3], "wb"); o.setnchannels(1); o.setsampwidth(2); o.setframerate(R); o.writeframes((y * 32767).astype(np.int16).tobytes())
    print("声", round(act, 3), "効果音", round(float(np.sqrt((fx ** 2).mean())), 3), "長さ", sec)
