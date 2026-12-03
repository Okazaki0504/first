"""YouTubeショート（1080×1920）を、アプリの実画面から組み立てる。
使い方: python3 content/make_shorts.py <撮影フォルダ> <科目ID> [<科目ID> ...]
撮影フォルダには <科目ID>/question.png, fx_00..25.png, answered.png, meta.json がある前提（capture.js で撮影）。
出力: docs/youtube/short_<科目ID>.mp4"""
import json, math, pathlib, struct, subprocess, sys, tempfile, textwrap, wave
from PIL import Image, ImageDraw, ImageFont, ImageFilter

ROOT = pathlib.Path(__file__).resolve().parent.parent
CAP = pathlib.Path(sys.argv[1])
OUT = ROOT / "docs/youtube"
OUT.mkdir(parents=True, exist_ok=True)
W, H = 1080, 1920
NAVY, NAVY2, GOLD, WHITE, GREEN = (24, 40, 92), (36, 64, 140), (226, 178, 62), (255, 255, 255), (126, 224, 138)
BOLD = str(ROOT / "app/assets/fonts/MPLUS1p-Bold.ttf")
REG = str(ROOT / "app/assets/fonts/MPLUS1p-Regular.ttf")
NAMES = {"eco": "経済学・経済政策", "fin": "財務・会計", "mgt": "企業経営理論", "ops": "運営管理", "law": "経営法務",
         "it": "経営情報システム", "sme": "中小企業経営・政策"}
f = lambda path, size: ImageFont.truetype(path, size)


def background():
    bg = Image.new("RGB", (W, H), NAVY)
    d = ImageDraw.Draw(bg)
    for y in range(H):
        t = y / (H - 1)
        d.line([(0, y), (W, y)], fill=tuple(round(NAVY2[i] + (NAVY[i] - NAVY2[i]) * t) for i in range(3)))
    return bg


def center(d, text, font, y, fill=WHITE, stroke=0):
    x0, y0, x1, y1 = d.textbbox((0, 0), text, font=font, stroke_width=stroke)
    d.text(((W - (x1 - x0)) / 2 - x0, y), text, font=font, fill=fill, stroke_width=stroke, stroke_fill=(10, 14, 36))
    return y1 - y0


def wrap(d, text, font, width):
    lines, cur = [], ""
    for ch in text:
        if d.textlength(cur + ch, font=font) > width:
            lines.append(cur)
            cur = ch
        else:
            cur += ch
    if cur:
        lines.append(cur)
    # 句読点や閉じかっこが行の先頭に来ないよう、前の行の末尾に移す
    for i in range(1, len(lines)):
        while lines[i] and lines[i][0] in "。、，．）」』！？%％" :
            lines[i - 1] += lines[i][0]
            lines[i] = lines[i][1:]
    return [l for l in lines if l]


def app_crop(path, bottom):
    """アプリの画面の上部（科目タブ〜選択肢・解説）を切り出して角丸の枠をつける"""
    im = Image.open(path).convert("RGB").crop((0, 0, 1320, bottom))
    w = 980
    im = im.resize((w, int(im.height * w / im.width)), Image.LANCZOS)
    mask = Image.new("L", im.size, 0)
    ImageDraw.Draw(mask).rounded_rectangle([0, 0, im.width - 1, im.height - 1], radius=36, fill=255)
    frame = Image.new("RGB", (im.width + 16, im.height + 16), (235, 238, 246))
    fmask = Image.new("L", frame.size, 0)
    ImageDraw.Draw(fmask).rounded_rectangle([0, 0, frame.width - 1, frame.height - 1], radius=44, fill=255)
    return im, mask, frame, fmask


def paste_app(bg, path, top, bottom=1560):
    im, mask, frame, fmask = app_crop(path, bottom)
    x = (W - frame.width) // 2
    bg.paste(frame, (x, top - 8), fmask)
    bg.paste(im, (x + 8, top), mask)
    return top + im.height


def title_band(d, text, y=150, size=76, fill=WHITE):
    return center(d, text, f(BOLD, size), y, fill, stroke=4)


def scene_hook(subj):
    bg = background()
    d = ImageDraw.Draw(bg)
    center(d, "【中小企業診断士 1次】", f(BOLD, 64), 560, GOLD)
    center(d, NAMES[subj], f(BOLD, 120), 700, WHITE, stroke=5)
    center(d, "この問題、解ける？", f(BOLD, 96), 900, WHITE, stroke=5)
    d.rounded_rectangle([W / 2 - 300, 1110, W / 2 + 300, 1210], radius=50, outline=GOLD, width=5)
    center(d, "3秒で答えてね", f(BOLD, 56), 1128, GOLD)
    return bg


def scene_question(cap, count=None):
    bg = background()
    d = ImageDraw.Draw(bg)
    title_band(d, "4つから選んで！")
    bottom_y = paste_app(bg, cap / "question.png", 280, 1560)
    if count:
        r = 110
        cy = bottom_y + (H - bottom_y) // 2 - 10
        d.ellipse([W / 2 - r, cy - r, W / 2 + r, cy + r], fill=GOLD)
        center(d, str(count), f(BOLD, 160), cy - 105, NAVY)
    else:
        center(d, "正解はどれ？", f(BOLD, 64), bottom_y + 120, GOLD)
    return bg


def scene_fx(cap, frame):
    bg = background()
    d = ImageDraw.Draw(bg)
    title_band(d, "正解は…！", fill=GOLD)
    paste_app(bg, frame, 280, 1560)
    return bg


def scene_answer(cap, q):
    bg = background()
    d = ImageDraw.Draw(bg)
    title_band(d, "正解！", fill=GREEN)
    bottom_y = paste_app(bg, cap / "answered.png", 280, 1560)
    ans = "ABCD"[q["answer"]] if False else q["choices"][q["answer"]]
    box_top = bottom_y + 30
    d.rounded_rectangle([60, box_top, W - 60, H - 70], radius=36, fill=(15, 20, 48), outline=GOLD, width=5)
    y = box_top + 24
    fa = f(BOLD, 56)
    for line in wrap(d, "正解：" + ans, fa, W - 200):
        center(d, line, fa, y, GOLD)
        y += 74
    fe = f(REG, 42)
    for line in wrap(d, q["explanation"], fe, W - 200)[:4]:
        d.text((100, y + 10), line, font=fe, fill=WHITE)
        y += 62
    return bg


def scene_cta():
    bg = background()
    d = ImageDraw.Draw(bg)
    icon = Image.open(ROOT / "docs/app_icon_1024.png").convert("RGB").resize((360, 360), Image.LANCZOS)
    m = Image.new("L", icon.size, 0)
    ImageDraw.Draw(m).rounded_rectangle([0, 0, 359, 359], radius=80, fill=255)
    bg.paste(icon, ((W - 360) // 2, 420), m)
    center(d, "1次・2次 1,100問を", f(BOLD, 72), 860, WHITE, stroke=4)
    center(d, "ゲーム感覚で攻略", f(BOLD, 72), 960, WHITE, stroke=4)
    center(d, "アプリ名", f(BOLD, 56), 1150, GOLD)
    center(d, "「中小企業診断士 学習アプリ」", f(BOLD, 64), 1230, WHITE)
    d.rounded_rectangle([W / 2 - 330, 1400, W / 2 + 330, 1510], radius=55, fill=GOLD)
    center(d, "App Storeで検索！", f(BOLD, 56), 1420, NAVY)
    return bg


def tone(samples, rate, start, dur, freq, vol=0.35, decay=8.0):
    s0 = int(start * rate)
    for i in range(int(dur * rate)):
        t = i / rate
        if s0 + i < len(samples):
            samples[s0 + i] += vol * math.sin(2 * math.pi * freq * t) * math.exp(-decay * t)


def make(subj):
    cap = CAP / subj
    meta = json.loads((cap / "meta.json").read_text())
    q = meta["q"]
    tmp = pathlib.Path(tempfile.mkdtemp())
    seq = []  # (画像, 秒)

    def add(img, sec):
        p = tmp / f"s{len(seq):03d}.png"
        img.save(p)
        seq.append((p, sec))

    add(scene_hook(subj), 2.5)
    add(scene_question(cap), 2.5)
    for n in (3, 2, 1):
        add(scene_question(cap, n), 1.0)
    for i in range(12):  # 会心の一撃の演出（撮影した連続コマ）
        add(scene_fx(cap, cap / f"fx_{i:02d}.png"), 0.09)
    add(scene_answer(cap, q), 6.0)
    add(scene_cta(), 4.0)
    total = sum(s for _, s in seq)

    # 効果音：カウントダウンの「ピッ」と正解の「ピロン」
    rate = 44100
    samples = [0.0] * int((total + 0.5) * rate)
    t_count = 2.5 + 2.5
    for k in range(3):
        tone(samples, rate, t_count + k, 0.15, 880)
    t_ans = t_count + 3
    tone(samples, rate, t_ans, 0.5, 1046, 0.4, 5)
    tone(samples, rate, t_ans + 0.12, 0.6, 1568, 0.35, 5)
    tone(samples, rate, t_ans + 1.08, 0.5, 1318, 0.3, 6)
    wav = tmp / "se.wav"
    with wave.open(str(wav), "w") as w:
        w.setnchannels(1); w.setsampwidth(2); w.setframerate(rate)
        w.writeframes(b"".join(struct.pack("<h", int(max(-1, min(1, s)) * 32000)) for s in samples))

    lst = tmp / "list.txt"
    lst.write_text("".join(f"file '{p}'\nduration {s}\n" for p, s in seq) + f"file '{seq[-1][0]}'\n")
    out = OUT / f"short_{subj}.mp4"
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", str(lst), "-i", str(wav),
                    "-vf", "fps=30,format=yuv420p", "-c:v", "libx264", "-preset", "medium", "-crf", "20",
                    "-c:a", "aac", "-b:a", "128k", "-shortest", "-movflags", "+faststart", str(out)], check=True)
    print(out, f"{total:.1f}s", q["id"])


if __name__ == "__main__":
    for s in sys.argv[2:]:
        make(s)
