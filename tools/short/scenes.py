"""宣伝ショート「10%値下げの罠」の絵。draw(場面, 場面内の経過秒, 場面の長さ) が 1080×1920 の1コマを返す。
絵コンテも完成動画もこの関数で描く。重要な文字は YouTube のボタンや題名に隠れない範囲（上から約1450pxまで、右端を避ける）に置く。"""
import functools, json, math, os, pathlib, random
from PIL import Image, ImageDraw, ImageFont, ImageEnhance

ROOT = pathlib.Path(__file__).resolve().parents[2]
CAP = pathlib.Path(os.environ["SHORT_CAP"])  # capture_short.js / capture_tower.js の出力
W, H = 1080, 1920
NAVY, WIN, GOLD, WHITE, RED, GREEN, SKY, MUTED = (13, 17, 40), (28, 36, 78), (245, 196, 78), (255, 255, 255), (255, 92, 92), (126, 224, 138), (92, 196, 245), (170, 178, 215)
CREAM = (238, 232, 212)


@functools.lru_cache(None)
def font(kind, size):
    return ImageFont.truetype(str(ROOT / "app/assets/fonts" / {"dot": "DotGothic16-Regular.ttf", "b": "MPLUS1p-Bold.ttf"}[kind]), size)


@functools.lru_cache(None)
def sprite(name, k, flip=False):
    im = Image.open(ROOT / f"app/assets/game/{name}.png").convert("RGBA")
    im = im.crop(im.getbbox())
    if flip:
        im = im.transpose(Image.FLIP_LEFT_RIGHT)
    return im.resize((im.width * k, im.height * k), Image.NEAREST)


@functools.lru_cache(200)
def cap(name):
    return Image.open(CAP / f"{name}.png").convert("RGB")


ease = lambda x: 1 - (1 - max(0, min(1, x))) ** 3
clamp = lambda x, a=0.0, b=1.0: max(a, min(b, x))
pop = lambda x: 0 if x <= 0 else (1 + 0.35 * math.exp(-7 * x) * math.cos(16 * x))  # 飛び出して落ち着く


def text(d, xy, s, f, fill=WHITE, anchor="mm", stroke=0, sc=(8, 10, 28)):
    d.text(xy, s, font=f, fill=fill, anchor=anchor, stroke_width=stroke, stroke_fill=sc)


def big(im, y, s, size, fill=WHITE, scale=1.0, x=W // 2, kind="b"):
    if scale <= 0:
        return
    text(ImageDraw.Draw(im), (x, y), s, font(kind, max(8, int(size * scale))), fill, stroke=max(4, size // 12))


def window(d, box, fill=WIN, line=CREAM):
    d.rectangle(box, fill=line)
    d.rectangle([box[0] + 7, box[1] + 7, box[2] - 7, box[3] - 7], fill=fill)


def dialog(im, lines, t, name=None, y=1195, cps=16):
    """RPGの会話の窓。1文字ずつ出す"""
    d = ImageDraw.Draw(im)
    h = 70 + 82 * len(lines)
    window(d, [50, y, W - 50, y + h])
    if name:
        window(d, [80, y - 52, 80 + 50 + 46 * len(name), y + 18])
        text(d, (105, y - 17), name, font("dot", 44), GOLD, "lm")
    n = int(t * cps) if t < 90 else 999
    for i, l in enumerate(lines):
        text(d, (100, y + 76 + 82 * i), l[:max(0, n)], font("dot", 60), WHITE, "lm")
        n -= len(l)
    if n >= 0 and int(t * 3) % 2 == 0:
        d.polygon([(W - 120, y + h - 46), (W - 84, y + h - 46), (W - 102, y + h - 24)], fill=CREAM)


@functools.lru_cache(None)
def market():
    """夜の市場（ドット絵）。1/12 の大きさで描いて拡大"""
    w, h = 90, 160
    im = Image.new("RGB", (w, h), (24, 26, 66)); d = ImageDraw.Draw(im)
    r = random.Random(3)
    for y in range(95):
        d.line([(0, y), (w, y)], fill=(24 + y // 5, 26 + y // 7, 66 + y // 3))
    for _ in range(45):
        im.putpixel((r.randrange(w), r.randrange(60)), r.choice([(255, 255, 255), (170, 180, 230)]))
    for x, hh in [(-4, 26), (14, 18), (60, 22), (76, 30)]:   # 遠くの家
        d.rectangle([x, 95 - hh, x + 17, 95], fill=(38, 34, 72)); d.polygon([(x - 2, 95 - hh), (x + 8, 85 - hh), (x + 19, 95 - hh)], fill=(52, 42, 84))
        d.rectangle([x + 6, 100 - hh, x + 9, 103 - hh], fill=(245, 196, 78))
    d.rectangle([0, 95, w, h], fill=(96, 72, 52))
    for _ in range(170):
        im.putpixel((r.randrange(w), r.randrange(96, h)), r.choice([(120, 92, 66), (78, 58, 44)]))
    return im.resize((W, H), Image.NEAREST)


@functools.lru_cache(None)
def stall():
    """商人の屋台（64×52 のドット絵）"""
    im = Image.new("RGBA", (64, 52)); d = ImageDraw.Draw(im); o = (18, 20, 44)
    for x in (4, 57):
        d.rectangle([x, 12, x + 2, 50], fill=(120, 78, 44), outline=o)
    d.rectangle([1, 2, 62, 13], fill=o)
    for i in range(6):
        d.rectangle([2 + i * 10, 3, 11 + i * 10, 11], fill=(214, 70, 70) if i % 2 == 0 else (240, 232, 214)); d.rectangle([3 + i * 10, 12, 10 + i * 10, 13], fill=(170, 48, 52) if i % 2 == 0 else (200, 192, 176))
    d.rectangle([2, 33, 61, 50], fill=(150, 100, 58), outline=o); d.line([(3, 37), (60, 37)], fill=(110, 70, 40)); d.line([(3, 44), (60, 44)], fill=(110, 70, 40))
    for i in range(6):   # 商品（つぼ）
        x = 6 + i * 9; c = [(92, 196, 245), (126, 224, 138), (245, 150, 90)][i % 3]
        d.rectangle([x, 27, x + 5, 32], fill=c, outline=o); d.rectangle([x + 1, 25, x + 4, 26], fill=o)
    return im.resize((64 * 13, 52 * 13), Image.NEAREST)


def scene_stage(t, hp, sad=0.0, sign=True, shake=0):
    im = market().copy(); d = ImageDraw.Draw(im)
    sx = int(shake * math.sin(t * 70))
    m = sprite("res_merchant", 16); bob = int(6 * math.sin(t * 5))
    st = stall(); x0 = (W - st.width) // 2 + sx
    im.paste(m, ((W - m.width) // 2 + sx, 712 + bob), m)
    im.paste(st, (x0, 505), st)
    # 店のHP
    window(d, [120, 410, W - 120, 492], (16, 20, 48))
    text(d, (150, 451), "店のHP", font("dot", 42), WHITE, "lm")
    d.rectangle([310, 436, W - 150, 466], fill=(50, 24, 40)); c = GREEN if hp > .5 else GOLD if hp > .25 else RED
    d.rectangle([310, 436, 310 + int((W - 460) * hp), 466], fill=c)
    return im


def s_hook(t, D):
    hp = 1 - .88 * ease((t - .9) / 1.6)
    im = scene_stage(t, hp, shake=9 if .9 < t < 1.5 else 0)
    big(im, 190, "たった10％の値下げが", 82, WHITE, 1 if t < .05 else pop(t + .15))
    big(im, 312, "この店を、つぶす。", 104, RED, pop(t - .8) if t > .8 else 0)
    s = pop(t + .1)
    d = ImageDraw.Draw(im); d.rounded_rectangle([640, 1010, 940, 1140], 14, fill=(220, 50, 50), outline=WHITE, width=8)
    text(d, (790, 1075), "10％OFF", font("b", 66), WHITE)
    dialog(im, ["安くすれば、もっと売れて", "もうかるはず……だよね？"], t + .3, "商人", cps=22)
    return im


def s_ask(t, D):
    im = ImageEnhance.Brightness(market()).enhance(.45); d = ImageDraw.Draw(im)
    big(im, 175, "同じだけ儲けるには", 78); big(im, 290, "何％多く売ればいい？", 92, GOLD)
    window(d, [90, 380, W - 90, 640])
    m = sprite("res_merchant", 9); im.paste(m, (125, 425), m)
    for i, (a, b, c) in enumerate([("売値", "1,000円 → 900円", GOLD), ("仕入れ値", "600円のまま", WHITE)]):
        if t > .1 + .8 * i:
            text(d, (310, 460 + 100 * i), a, font("dot", 46), MUTED, "lm"); text(d, (515, 460 + 100 * i), b, font("dot", 50), c, "lm")
    opts = ["10％", "20％", "33％", "50％"]
    if t > 1.6:
        cur = int((t - 1.6) * 2.2) % 4
        for i, o in enumerate(opts):
            x, y = 90 + (i % 2) * 460, 690 + (i // 2) * 190
            window(d, [x, y, x + 440, y + 165], (44, 56, 116) if i == cur else WIN, GOLD if i == cur else CREAM)
            text(d, (x + 240, y + 84), o, font("b", 86), WHITE)
            if i == cur:
                d.polygon([(x + 48, y + 56), (x + 48, y + 112), (x + 92, y + 84)], fill=GOLD)
        k = clamp((t - 1.6) / (D - 1.6)); d.rectangle([90, 1088, W - 90, 1116], fill=(50, 54, 90)); d.rectangle([90, 1088, 90 + int((W - 180) * (1 - k)), 1116], fill=SKY)
    dialog(im, ["あなたなら、どれを選ぶ？"], t - 1.4, y=1195)
    return im


def monster(im, cx, cy, k, a=1.0):
    q = cap("question"); box = q.crop((390, 300, 600, 510))   # アプリの魔物
    key = Image.new("L", box.size, 0); px, kp = box.load(), key.load()
    for y in range(box.height):
        for x in range(box.width):
            r, g, b = px[x, y]
            if (g > 120 and b > 180) or (r < 25 and g < 30 and b < 45):
                kp[x, y] = int(255 * a)
    s = (int(box.width * k), int(box.height * k)); im.paste(box.resize(s, Image.NEAREST), (int(cx - s[0] / 2), int(cy - s[1] / 2)), key.resize(s, Image.NEAREST))


def s_trap(t, D):
    im = Image.new("RGB", (W, H), (22, 12, 30)); d = ImageDraw.Draw(im)
    for i in range(18):
        a = i / 18 * 2 * math.pi + t * .4
        d.polygon([(540, 760), (540 + 1500 * math.cos(a), 760 + 1500 * math.sin(a)), (540 + 1500 * math.cos(a + .17), 760 + 1500 * math.sin(a + .17))], fill=(58, 20, 44))
    if t > .9:
        monster(im, 540, 760 + 14 * math.sin(t * 6), 2.9 * pop(t - .9))
    big(im, 200, "「10％」と答えた人", 84); big(im, 330, "罠です。", 130, RED, pop(t - 1.0) if t > 1 else 0)
    dialog(im, ["「CVP分析」の魔物が", "あらわれた！"], t - 1.0, cps=24)
    if .85 < t < 1.0:
        im = Image.blend(im, Image.new("RGB", (W, H), WHITE), .8)
    return im


def app(im, shot, top=350, y0=0, y1=1400, width=960):
    """アプリの実画面（ふちつき）"""
    c = shot.crop((0, y0, shot.width, y1)); c = c.resize((width, int(c.height * width / c.width)), Image.LANCZOS)
    x = (W - width) // 2; d = ImageDraw.Draw(im)
    d.rounded_rectangle([x - 12, top - 12, x + width + 12, top + c.height + 12], 34, fill=CREAM)
    m = Image.new("L", c.size, 0); ImageDraw.Draw(m).rounded_rectangle([0, 0, *c.size], 26, fill=255); im.paste(c, (x, top), m)
    return x, top, width / shot.width


@functools.lru_cache(None)
def night():
    im = Image.new("RGB", (W, H)); d = ImageDraw.Draw(im)
    for y in range(H):
        k = y / H; d.line([(0, y), (W, y)], fill=(int(40 - 26 * k), int(48 - 30 * k), int(118 - 74 * k)))
    return im


def finger(im, x, y, r):
    ov = Image.new("RGBA", im.size); ImageDraw.Draw(ov).ellipse([x - r, y - r, x + r, y + r], fill=(255, 255, 255, 120), outline=(255, 255, 255, 230), width=6); im.paste(ov, (0, 0), ov)


def burst_frame(name, sec):
    """slowfx=1（6倍ゆっくり）で撮ったコマから、実際の速さで sec 秒の時点のものを選ぶ"""
    ts = json.loads((CAP / f"{name}.json").read_text()); i = max(i for i, v in enumerate(ts) if v / 6000 <= max(0, sec) + 1e-6)
    return cap(f"{name}_{i:03d}")


def s_battle(t, D, hit=2.6):
    im = night().copy()
    if t < .9:
        big(im, 200, "この謎に、挑む。", 104, GOLD); x, y, k = app(im, cap("dungeon"), y0=420, y1=1590, top=330)
        if t > .45: finger(im, x + 729 * k, y + (1487 - 420) * k, 26 + 90 * (t - .45))
        return im
    s = t - .9
    if t < hit:
        big(im, 200, "魔物を倒す＝問題を解く", 82); x, y, k = app(im, cap("question"), y0=110, y1=1500, top=310)
        if t > hit - .35: finger(im, x + 500 * k, y + (1232 - 110) * k, 24 + 120 * (t - hit + .35))
        return im
    u = t - hit; shot = burst_frame("crit", u * .75); z = 1 + .05 * math.exp(-6 * u)
    big(im, 200, "正解で、会心の一撃！", 92, GOLD, pop(u)); app(im, shot, y0=110, y1=1500, top=310, width=int(960 * z))
    if u < .1: im = Image.blend(im, Image.new("RGB", (W, H), WHITE), .7)
    return im


def s_answer(t, D):
    im = night().copy(); d = ImageDraw.Draw(im)
    for i in range(24):
        a = i / 24 * 2 * math.pi + t * .25; d.polygon([(540, 700), (540 + 1600 * math.cos(a), 700 + 1600 * math.sin(a)), (540 + 1600 * math.cos(a + .13), 700 + 1600 * math.sin(a + .13))], fill=(46, 56, 128))
    big(im, 330, "正解は……", 88)
    if t > .7:
        text(d, (540, 690), "約33％", font("b", int(270 * pop(t - .7))), GOLD, stroke=20)
        big(im, 920, "多く売って、やっと同じ儲け", 70)
    dialog(im, ["5,000個で足りたのに、", "6,667個も売らないと……！"], t - 1.0, "商人", cps=26)
    return im


def coin(d, x, y, r, a=1):
    d.ellipse([x - r, y - r, x + r, y + r], fill=(150, 100, 20)); d.ellipse([x - r + 7, y - r + 7, x + r - 7, y + r - 7], fill=GOLD); text(d, (x, y), "100", font("b", int(r * .72)), (120, 78, 10))


def s_why(t, D):
    im = night().copy(); d = ImageDraw.Draw(im)
    big(im, 180, "値下げは「1割」", 88); big(im, 300, "儲けは「4分の1」消えた", 88, RED if t > 3.6 else WHITE, 1 if t > 3.6 else 0)
    for i, (lab, n, val) in enumerate([("値下げ前", 4, "儲け 400円"), ("値下げ後", 3, "儲け 300円")]):
        if i == 1 and t < 1.5: continue
        y = 400 + i * 350; window(d, [70, y, W - 70, y + 310]); text(d, (110, y + 55), lab, font("dot", 50), MUTED, "lm"); text(d, (W - 110, y + 55), val, font("b", 60), GOLD if i == 0 else RED, "rm")
        for c in range(4):
            x, cy = 205 + c * 222, y + 195
            if c < n: coin(d, x, cy, 84)
            else:
                k = clamp((t - 2.2) / .9)
                d.ellipse([x - 84, cy - 84, x + 84, cy + 84], outline=(120, 128, 170), width=6)
                if k < 1: coin(d, x + 260 * k, cy - 520 * k + 500 * k * k, 84)
                else: text(d, (x, cy), "×", font("b", 110), RED)
    dialog(im, ["だから 400÷300 で、", "約1.33倍 売る必要がある。"], t - 3.2, cps=20)
    return im


def s_world(t, D):
    k = ease(t / D); w = Image.open(ROOT / "app/assets/game/world.png").convert("RGB") if not hasattr(s_world, "w") else s_world.w
    s_world.w = w
    v = w.crop((0, int(660 - 330 * k), 360, int(660 - 330 * k) + 300)).resize((1080, 900), Image.NEAREST)   # 第3の島は見せない
    im = night().copy(); im.paste(v, (0, 330)); d = ImageDraw.Draw(im); d.rectangle([0, 322, W, 332], fill=CREAM); d.rectangle([0, 1228, W, 1238], fill=CREAM)
    big(im, 130, "こんな謎が", 72); big(im, 240, "1,100問", 130, GOLD, pop(t - .3))
    sh = sprite("shin1", 5); x = int(150 + 560 * k); im.paste(sh, (x, 1000 + int(-abs(math.sin(t * 7)) * 34)), sh)
    d.rounded_rectangle([90, 1280, W - 90, 1420], 20, fill=(16, 20, 48), outline=GOLD, width=6); text(d, (540, 1350), "1次7科目 ＋ 2次4事例", font("b", 66), WHITE)
    return im


def s_tower(t, D):
    im = night().copy(); d = ImageDraw.Draw(im); big(im, 170, "忘れたころに、また現れる", 78); big(im, 285, "復習の塔", 100, GOLD)
    app(im, cap("tower"), y0=110, y1=1080, top=370, width=860)
    n = int(clamp((t - .4) / 1.6) * 4 + .001)
    for i, s in enumerate(["1日後", "3日後", "7日後", "14日後"]):
        x = 65 + i * 240; on = i < n; window(d, [x, 1270, x + 228, 1400], (60, 50, 20) if on else WIN, GOLD if on else MUTED); text(d, (x + 114, 1335), s, font("b", 54), GOLD if on else MUTED)
    return im


@functools.lru_cache(None)
def icon():
    im = Image.open(ROOT / "docs/app_icon_1024.png").convert("RGB").resize((330, 330), Image.LANCZOS); m = Image.new("L", im.size, 0); ImageDraw.Draw(m).rounded_rectangle([0, 0, 329, 329], 74, fill=255); return im, m


def s_cta(t, D):
    im = night().copy(); d = ImageDraw.Draw(im); ic, m = icon(); im.paste(ic, (375, 190), m)
    big(im, 600, "中小企業診断士 学習アプリ", 76); text(d, (540, 690), "広告なし・登録不要・オフラインOK", font("b", 46), MUTED)
    d.rounded_rectangle([80, 770, W - 80, 1090], 28, fill=(16, 20, 48), outline=GOLD, width=7)
    for i, s in enumerate(["① チャンネル名をタップ", "② プロフィールのリンクへ"]):
        text(d, (140, 860 + i * 140), s, font("b", 66), GOLD if int(t * 2) % 2 == i else WHITE, "lm")
    dialog(im, ["知らないままだと……"], t - 1.6, y=1195)
    return im


SCENES = {"hook": s_hook, "ask": s_ask, "trap": s_trap, "battle": s_battle, "answer": s_answer, "why": s_why, "world": s_world, "tower": s_tower, "cta": s_cta}


def draw(scene, t, D):
    return SCENES[scene](t, D)
