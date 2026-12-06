"""シンプルなアプリアイコン（候補A/B/C）を生成する。使い方: python3 content/make_icon.py B --install（採用は案B）"""
import json, sys, pathlib
from PIL import Image, ImageDraw, ImageFont
ROOT = pathlib.Path(__file__).resolve().parent.parent
S = 4096  # 4倍で描いてから縮小（アンチエイリアス）
NAVY, NAVY2, GOLD, WHITE = (24, 40, 92), (36, 64, 140), (226, 178, 62), (255, 255, 255)
FONT = str(ROOT / "app/assets/fonts/MPLUS1p-Bold.ttf")

def gradient(top, bottom):
    im = Image.new("RGB", (S, S), top)
    d = ImageDraw.Draw(im)
    for y in range(S):
        t = y / (S - 1)
        d.line([(0, y), (S, y)], fill=tuple(round(top[i] + (bottom[i] - top[i]) * t) for i in range(3)))
    return im

def centered_text(d, text, size, cy, fill):
    f = ImageFont.truetype(FONT, size)
    x0, y0, x1, y1 = d.textbbox((0, 0), text, font=f)
    d.text(((S - (x1 - x0)) / 2 - x0, cy - (y1 - y0) / 2 - y0), text, font=f, fill=fill)

def icon_a():  # 開いた本＋上向きのチェック
    im = gradient(NAVY2, NAVY); d = ImageDraw.Draw(im)
    cx, top, bot = S / 2, S * 0.40, S * 0.74
    w = S * 0.30
    d.polygon([(cx, top + S*0.03), (cx - w, top - S*0.02), (cx - w, bot - S*0.05), (cx, bot)], fill=WHITE)
    d.polygon([(cx, top + S*0.03), (cx + w, top - S*0.02), (cx + w, bot - S*0.05), (cx, bot)], fill=(232, 236, 246))
    lw = int(S * 0.055)
    d.line([(S*0.36, S*0.25), (S*0.47, S*0.34), (S*0.68, S*0.12)], fill=GOLD, width=lw, joint="curve")
    for p in [(S*0.36, S*0.25), (S*0.68, S*0.12)]:
        d.ellipse([p[0]-lw/2, p[1]-lw/2, p[0]+lw/2, p[1]+lw/2], fill=GOLD)
    return im

def icon_b():  # 「診」の文字＋金のライン
    im = gradient(NAVY2, NAVY); d = ImageDraw.Draw(im)
    centered_text(d, "診", int(S * 0.56), S * 0.46, WHITE)
    d.rounded_rectangle([S*0.30, S*0.78, S*0.70, S*0.81], radius=S*0.015, fill=GOLD)
    return im

def icon_c():  # 白地に紺の円章「診」＋金の星
    im = Image.new("RGB", (S, S), (246, 247, 251)); d = ImageDraw.Draw(im)
    r = S * 0.36
    d.ellipse([S/2 - r, S/2 - r, S/2 + r, S/2 + r], fill=NAVY)
    r2 = r * 0.90
    d.ellipse([S/2 - r2, S/2 - r2, S/2 + r2, S/2 + r2], outline=GOLD, width=int(S * 0.012))
    centered_text(d, "診", int(S * 0.38), S * 0.50, WHITE)
    return im

MAKERS = {"A": icon_a, "B": icon_b, "C": icon_c}

# ---- v2.0：盾と剣の紋章に「診」（RPG感） ----
def _sword(d, angle_deg, cx, cy, length, color_blade=(232, 236, 246), color_guard=GOLD):
    """中心(cx,cy)を通り、angle_deg 傾いた剣（先端が上）を描く"""
    import math
    a = math.radians(angle_deg)
    ux, uy = math.sin(a), -math.cos(a)   # 先端方向
    px_, py_ = math.cos(a), math.sin(a)  # 幅方向
    def P(t, w):  # t: 中心からの距離（先端が正）, w: 幅方向
        return (cx + ux * t + px_ * w, cy + uy * t + py_ * w)
    L, bw = length, S * 0.032
    blade = [P(-L * 0.18, -bw), P(L * 0.42, -bw), P(L * 0.5, 0), P(L * 0.42, bw), P(-L * 0.18, bw)]
    d.polygon(blade, fill=color_blade)
    d.line([P(-L * 0.16, 0), P(L * 0.44, 0)], fill=(180, 188, 210), width=int(S * 0.008))
    gw = S * 0.11
    d.polygon([P(-L * 0.18, -gw), P(-L * 0.18, gw), P(-L * 0.23, gw), P(-L * 0.23, -gw)], fill=color_guard)
    d.polygon([P(-L * 0.23, -bw * 0.7), P(-L * 0.23, bw * 0.7), P(-L * 0.42, bw * 0.7), P(-L * 0.42, -bw * 0.7)], fill=(120, 72, 40))
    r = S * 0.035
    x, y = P(-L * 0.46, 0)
    d.ellipse([x - r, y - r, x + r, y + r], fill=color_guard)

def _shield_path(cx, top, w, h):
    """上辺がまっすぐで下が尖る盾の輪郭"""
    import math
    pts = [(cx - w / 2, top), (cx + w / 2, top)]
    for i in range(1, 41):  # 右側のカーブ
        t = i / 40
        pts.append((cx + w / 2 * (1 - t ** 1.8), top + h * 0.45 + (h * 0.55) * math.sin(t * math.pi / 2)))
    for i in range(39, 0, -1):  # 左側
        t = i / 40
        pts.append((cx - w / 2 * (1 - t ** 1.8), top + h * 0.45 + (h * 0.55) * math.sin(t * math.pi / 2)))
    return pts

def icon_d():  # 紺の盾＋交差した2本の剣（刃先が上に出る）、白い「診」
    im = gradient(NAVY2, NAVY); d = ImageDraw.Draw(im)
    _sword(d, -42, S / 2, S * 0.5, S * 1.2)
    _sword(d, 42, S / 2, S * 0.5, S * 1.2)
    cx, top, w, h = S / 2, S * 0.24, S * 0.5, S * 0.58
    d.polygon(_shield_path(cx, top - S * 0.025, w + S * 0.06, h + S * 0.05), fill=GOLD)
    d.polygon(_shield_path(cx, top, w, h), fill=(30, 52, 120))
    centered_text(d, "診", int(S * 0.32), top + h * 0.42, WHITE)
    return im

def icon_e():  # 金の盾＋交差した2本の剣、紺の「診」（明るく目立つ）
    im = gradient((44, 30, 90), (18, 20, 56)); d = ImageDraw.Draw(im)
    _sword(d, -42, S / 2, S * 0.5, S * 1.2)
    _sword(d, 42, S / 2, S * 0.5, S * 1.2)
    cx, top, w, h = S / 2, S * 0.24, S * 0.5, S * 0.58
    d.polygon(_shield_path(cx, top - S * 0.025, w + S * 0.06, h + S * 0.05), fill=(250, 236, 190))
    d.polygon(_shield_path(cx, top, w, h), fill=GOLD)
    d.polygon(_shield_path(cx, top + S * 0.045, w - S * 0.09, h - S * 0.1), fill=(250, 214, 110))
    centered_text(d, "診", int(S * 0.3), top + h * 0.42, (24, 40, 92))
    return im

def icon_f():  # 紺の盾に「診」、下で剣が交差し、赤いリボンの帯
    im = gradient(NAVY2, NAVY); d = ImageDraw.Draw(im)
    _sword(d, -138, S / 2, S * 0.62, S * 1.05)   # 刃先が左下・右下へ（柄が上）
    _sword(d, 138, S / 2, S * 0.62, S * 1.05)
    cx, top, w, h = S / 2, S * 0.12, S * 0.56, S * 0.62
    d.polygon(_shield_path(cx, top - S * 0.025, w + S * 0.06, h + S * 0.05), fill=GOLD)
    d.polygon(_shield_path(cx, top, w, h), fill=(232, 236, 246))
    centered_text(d, "診", int(S * 0.33), top + h * 0.42, (24, 40, 92))
    d.polygon([(S * 0.16, S * 0.76), (S * 0.84, S * 0.76), (S * 0.9, S * 0.83), (S * 0.84, S * 0.9), (S * 0.16, S * 0.9), (S * 0.1, S * 0.83)], fill=(181, 82, 59))
    d.polygon([(S * 0.16, S * 0.76), (S * 0.84, S * 0.76), (S * 0.84, S * 0.785), (S * 0.16, S * 0.785)], fill=(210, 110, 80))
    return im

MAKERS.update({"D": icon_d, "E": icon_e, "F": icon_f})

# ---- v2.0 採用案：案2（金の盾）を洗練させた版 ----
def _vgrad(size, top, bottom):
    g = Image.new("RGB", size, top)
    d = ImageDraw.Draw(g)
    for y in range(size[1]):
        t = y / max(1, size[1] - 1)
        d.line([(0, y), (size[0], y)], fill=tuple(round(top[i] + (bottom[i] - top[i]) * t) for i in range(3)))
    return g

def _fill(im, poly, top, bottom):
    """多角形をたて方向のグラデーションで塗る"""
    m = Image.new("L", im.size, 0)
    ImageDraw.Draw(m).polygon(poly, fill=255)
    im.paste(_vgrad(im.size, top, bottom), (0, 0), m)

def _sword2(im, angle_deg, cx, cy, L):
    import math
    d = ImageDraw.Draw(im)
    a = math.radians(angle_deg)
    ux, uy = math.sin(a), -math.cos(a)
    vx, vy = math.cos(a), math.sin(a)
    P = lambda t, w: (cx + ux * t + vx * w, cy + uy * t + vy * w)
    bw = S * 0.038
    # 刃（左右で明暗を分けて立体感）
    d.polygon([P(-L * 0.16, 0), P(L * 0.40, 0), P(L * 0.5, 0), P(L * 0.40, -bw), P(-L * 0.16, -bw)], fill=(245, 248, 255))
    d.polygon([P(-L * 0.16, 0), P(L * 0.40, 0), P(L * 0.5, 0), P(L * 0.40, bw), P(-L * 0.16, bw)], fill=(176, 186, 212))
    d.line([P(-L * 0.12, 0), P(L * 0.36, 0)], fill=(140, 152, 186), width=int(S * 0.01))  # 溝
    # つば（両端が上に反った金）
    g = S * 0.13
    guard = [P(-L * 0.15, -g), P(-L * 0.12, -g * 1.15), P(-L * 0.17, -g * 0.2), P(-L * 0.17, g * 0.2), P(-L * 0.12, g * 1.15), P(-L * 0.15, g),
             P(-L * 0.215, g * 0.25), P(-L * 0.215, -g * 0.25)]
    d.polygon(guard, fill=(240, 196, 80))
    d.polygon([P(-L * 0.19, -g * 0.9), P(-L * 0.19, g * 0.9), P(-L * 0.215, g * 0.25), P(-L * 0.215, -g * 0.25)], fill=(176, 128, 36))
    # 柄（革巻き）
    for k in range(5):
        t0 = -L * (0.215 + k * 0.042)
        d.polygon([P(t0, -bw * 0.75), P(t0, bw * 0.75), P(t0 - L * 0.04, bw * 0.75), P(t0 - L * 0.04, -bw * 0.75)],
                  fill=(120, 70, 36) if k % 2 == 0 else (92, 52, 26))
    # 柄頭の宝石
    x, y = P(-L * 0.45, 0)
    r = S * 0.042
    d.ellipse([x - r, y - r, x + r, y + r], fill=(240, 196, 80))
    r2 = r * 0.62
    d.ellipse([x - r2, y - r2, x + r2, y + r2], fill=(64, 156, 232))
    d.ellipse([x - r2 * 0.5, y - r2 * 0.6, x, y - r2 * 0.1], fill=(190, 232, 255))

def icon_g():
    from PIL import ImageFilter
    im = gradient((52, 34, 104), (14, 16, 48))
    # 盾の後ろのやわらかな光
    glow = Image.new("L", im.size, 0)
    ImageDraw.Draw(glow).ellipse([S * 0.16, S * 0.16, S * 0.84, S * 0.84], fill=150)
    glow = glow.filter(ImageFilter.GaussianBlur(S * 0.08))
    im.paste(Image.new("RGB", im.size, (255, 214, 120)), (0, 0), glow.point(lambda v: v * 0.45))
    _sword2(im, -44, S / 2, S * 0.46, S * 1.24)
    _sword2(im, 44, S / 2, S * 0.46, S * 1.24)
    d = ImageDraw.Draw(im)
    cx, top, w, h = S / 2, S * 0.2, S * 0.56, S * 0.64
    # 影
    sh = Image.new("L", im.size, 0)
    ImageDraw.Draw(sh).polygon(_shield_path(cx, top + S * 0.03, w + S * 0.06, h + S * 0.05), fill=160)
    im.paste(Image.new("RGB", im.size, (8, 8, 24)), (0, 0), sh.filter(ImageFilter.GaussianBlur(S * 0.02)))
    # 外枠（明るい金→濃い金）
    _fill(im, _shield_path(cx, top - S * 0.03, w + S * 0.07, h + S * 0.06), (255, 240, 190), (196, 140, 40))
    # 面取りの溝
    _fill(im, _shield_path(cx, top, w, h), (150, 100, 24), (120, 76, 16))
    # 盾の面（上が明るい金）
    _fill(im, _shield_path(cx, top + S * 0.018, w - S * 0.03, h - S * 0.035), (255, 226, 120), (226, 160, 46))
    # 内側の細い線
    d.line(_shield_path(cx, top + S * 0.06, w - S * 0.12, h - S * 0.14) + [_shield_path(cx, top + S * 0.06, w - S * 0.12, h - S * 0.14)[0]],
           fill=(255, 244, 200), width=int(S * 0.008))
    # 左上の光沢
    hl = Image.new("L", im.size, 0)
    ImageDraw.Draw(hl).polygon([(cx - w * 0.44, top + S * 0.03), (cx + w * 0.05, top + S * 0.03), (cx - w * 0.44, top + h * 0.55)], fill=70)
    im.paste(Image.new("RGB", im.size, (255, 255, 255)), (0, 0), hl.filter(ImageFilter.GaussianBlur(S * 0.01)))
    # 「診」：大きく、影つき
    f = ImageFont.truetype(FONT, int(S * 0.40))
    x0, y0, x1, y1 = d.textbbox((0, 0), "診", font=f)
    tx, ty = (S - (x1 - x0)) / 2 - x0, top + h * 0.40 - (y1 - y0) / 2 - y0
    d = ImageDraw.Draw(im)
    d.text((tx + S * 0.008, ty + S * 0.012), "診", font=f, fill=(150, 96, 20))
    d.text((tx, ty), "診", font=f, fill=(22, 34, 84))
    return im

MAKERS.update({"G": icon_g})

def install(big):
    out = ROOT / "app/ios/Runner/Assets.xcassets/AppIcon.appiconset"
    spec = json.load(open(out / "Contents.json"))
    for im in spec["images"]:
        px = round(float(im["size"].split("x")[0]) * int(im["scale"][0]))
        big.resize((px, px), Image.LANCZOS).save(out / im["filename"])
    big.resize((1024, 1024), Image.LANCZOS).save(ROOT / "docs/app_icon_1024.png")
    big.resize((512, 512), Image.LANCZOS).save(ROOT / "app/web/icons/Icon-512.png")
    big.resize((192, 192), Image.LANCZOS).save(ROOT / "app/web/icons/Icon-192.png")

if __name__ == "__main__":
    keys = [sys.argv[1]] if len(sys.argv) > 1 and sys.argv[1] in MAKERS else list(MAKERS)
    for k in keys:
        big = MAKERS[k]()
        if "--install" in sys.argv:
            install(big); print("installed", k)
        else:
            big.resize((1024, 1024), Image.LANCZOS).save(pathlib.Path(sys.argv[2] if len(sys.argv) > 2 and not sys.argv[2].startswith("--") else "/tmp") / f"icon_{k}.png")
