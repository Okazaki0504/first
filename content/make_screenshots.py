"""App Store 用スクリーンショット（6.9インチ：1320×2868）を、キャプション付きで合成する。
使い方: python3 content/make_screenshots.py <生の画面画像フォルダ>
生の画面画像は Web 版を 440×956・倍率3 で撮影したもの（raw_home.png など）。"""
import pathlib, sys
from PIL import Image, ImageDraw, ImageFont

ROOT = pathlib.Path(__file__).resolve().parent.parent
RAW = pathlib.Path(sys.argv[1])
OUT = ROOT / "docs/screenshots"
OUT.mkdir(parents=True, exist_ok=True)
W, H = 1320, 2868
NAVY, NAVY2, GOLD, WHITE = (24, 40, 92), (36, 64, 140), (226, 178, 62), (255, 255, 255)
BOLD = str(ROOT / "app/assets/fonts/MPLUS1p-Bold.ttf")
REG = str(ROOT / "app/assets/fonts/MPLUS1p-Regular.ttf")

SHOTS = [
    # (画面, 見出し, 補足, バッジ)。1枚目は検索結果で最も目立つので、価値と安心材料を詰める
    ("raw_world.png", "診断士の国を\n冒険して合格へ", "1次7科目・2次4事例をRPGで攻略", ["広告なし", "登録不要", "オフライン"]),
    ("raw_battle.png", "1,100問を\nバトルで攻略", "全問にヒント・解説つき", None),
    ("raw_dungeon.png", "論点ごとに\n習熟度が見える", "苦手は復習の塔で1→3→7→14日後に", None),
    ("raw_home.png", "相棒シンと\n毎日成長", "レベル・称号・装備・街が育つ", None),
    ("raw_sheet.png", "用語1,059語を\n図鑑で集める", "関連用語との比較表つき", None),
    ("raw_log.png", "勉強時間も過去問も\nひと目で管理", "グラフ・過去問の○×・実績バッジ", None),
]

def compose(raw, title, sub, badges, n):
    bg = Image.new("RGB", (W, H), NAVY)
    d = ImageDraw.Draw(bg)
    for y in range(H):  # 上が明るい紺のグラデーション
        t = y / (H - 1)
        d.line([(0, y), (W, y)], fill=tuple(round(NAVY2[i] + (NAVY[i] - NAVY2[i]) * t) for i in range(3)))
    ft, fs = ImageFont.truetype(BOLD, 104), ImageFont.truetype(REG, 50)
    y = 170
    for line in title.split("\n"):
        x0, y0, x1, y1 = d.textbbox((0, 0), line, font=ft)
        d.text(((W - (x1 - x0)) / 2 - x0, y), line, font=ft, fill=WHITE)
        y += 140
    d.rounded_rectangle([W / 2 - 90, y + 20, W / 2 + 90, y + 32], radius=6, fill=GOLD)
    x0, y0, x1, y1 = d.textbbox((0, 0), sub, font=fs)
    d.text(((W - (x1 - x0)) / 2 - x0, y + 70), sub, font=fs, fill=(210, 216, 236))
    if badges:  # 安心材料のバッジ（金の枠）
        fb = ImageFont.truetype(BOLD, 44)
        ws = [d.textbbox((0, 0), b, font=fb)[2] + 64 for b in badges]
        gap, total = 24, sum(ws) + 24 * (len(ws) - 1)
        bx, by = (W - total) / 2, y + 160
        for b, w in zip(badges, ws):
            d.rounded_rectangle([bx, by, bx + w, by + 80], radius=40, outline=GOLD, width=4, fill=(30, 48, 110))
            tx0, ty0, tx1, ty1 = d.textbbox((0, 0), b, font=fb)
            d.text((bx + (w - (tx1 - tx0)) / 2 - tx0, by + (80 - (ty1 - ty0)) / 2 - ty0), b, font=fb, fill=WHITE)
            bx += w + gap
        y += 110
    # 画面（角丸＋白い縁）
    shot = Image.open(raw).convert("RGB")
    sw = int(W * 0.80)
    sh = int(shot.height * sw / shot.width)
    shot = shot.resize((sw, sh), Image.LANCZOS)
    top = y + 200
    visible = min(sh, H - top + 200)  # 下端ははみ出してよい（下を切る）
    shot = shot.crop((0, 0, sw, min(sh, H - top)))
    mask = Image.new("L", shot.size, 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, shot.width - 1, shot.height + 80], radius=56, fill=255)
    frame = Image.new("RGB", (shot.width + 24, shot.height + 24), (235, 238, 246))
    fmask = Image.new("L", frame.size, 0)
    ImageDraw.Draw(fmask).rounded_rectangle([0, 0, frame.width - 1, frame.height + 80], radius=68, fill=255)
    left = (W - frame.width) // 2
    bg.paste(frame, (left, top - 12), fmask)
    bg.paste(shot, (left + 12, top), mask)
    out = OUT / f"screenshot_{n}.png"
    bg.save(out)
    return out

if __name__ == "__main__":
    for i, (f, t, s, b) in enumerate(SHOTS, 1):
        print(compose(RAW / f, t, s, b, i))
