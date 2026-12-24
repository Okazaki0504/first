"""連番の絵に字幕を重ね、音を付けて mp4 にする。使い方: python3 compose.py <絵のフォルダ> <timing.json> <音.wav> <出力.mp4> [字幕の終わり秒]"""
import glob, json, pathlib, subprocess, sys
from PIL import Image, ImageDraw, ImageFont
fr, tj, wav, out = sys.argv[1:5]; end = float(sys.argv[5]) if len(sys.argv) > 5 else 1e9
F = ImageFont.truetype(str(pathlib.Path(__file__).resolve().parents[2] / "app/assets/fonts/MPLUS1p-Bold.ttf"), 66)
rows = [r for r in json.load(open(tj)) if r["t0"] < end]; caps = []
for i, r in enumerate(rows):
    im = Image.new("RGBA", (1080, 150)); d = ImageDraw.Draw(im); f = F
    while d.textlength(r["cap"], font=f) > 940: f = F.font_variant(size=f.size - 2)
    d.text((543, 80), r["cap"], font=f, fill=(0, 0, 0, 130), anchor="mm", stroke_width=9, stroke_fill=(0, 0, 0, 130)); d.text((540, 75), r["cap"], font=f, fill="white", anchor="mm", stroke_width=6, stroke_fill=(20, 18, 16))
    caps.append((r["t0"], rows[i + 1]["t0"] if i + 1 < len(rows) else end, im))
p = subprocess.Popen(["ffmpeg", "-y", "-loglevel", "error", "-f", "rawvideo", "-pix_fmt", "rgb24", "-s", "1080x1920", "-r", "30", "-i", "-", "-i", wav, "-c:v", "libx264", "-preset", "veryfast", "-crf", "19", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "192k", "-shortest", "-movflags", "+faststart", out], stdin=subprocess.PIPE)
for i, f in enumerate(sorted(glob.glob(fr + "/f_*.jpg"))):
    im = Image.open(f).convert("RGB"); t = i / 30
    for a, b, c in caps:
        if a <= t < b: im.paste(c, (0, 1495), c)      # 足もとより下。YouTube のチャンネル名（下から1割）には重ならない
    p.stdin.write(im.tobytes())
p.stdin.close(); sys.exit(p.wait())
