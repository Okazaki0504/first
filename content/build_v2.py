"""v2.0 のデータを作る：ヒント入りの問題JSONと単語帳JSON、要確認の用語PDF。
使い方: python3 content/build_v2.py          （全科目）
        python3 content/build_v2.py --pdf    （要確認PDFも作る）"""
import sys, json, html, re, subprocess, pathlib, importlib
ROOT = pathlib.Path(__file__).resolve().parent.parent
sys.path.insert(0, str(ROOT / "content"))
ORDER = ["fin", "eco", "mgt", "ops", "law", "it", "sme", "c1", "c2", "c3", "c4"]
SUBJ = {"eco": "経済学・経済政策", "fin": "財務・会計", "mgt": "企業経営理論", "ops": "運営管理", "law": "経営法務",
        "it": "経営情報システム", "sme": "中小企業経営・政策", "c1": "事例I", "c2": "事例II", "c3": "事例III", "c4": "事例IV"}

def load(mod, name):
    try:
        return getattr(importlib.import_module(mod), name)
    except ModuleNotFoundError:
        return None

def keys(term):
    """用語から、問題文を探すときのキーワードを作る（かっこの中・外、英字略語）"""
    ks = {term}
    base = re.sub(r"[（(].*?[）)]", "", term).strip()
    if base: ks.add(base)
    for m in re.findall(r"[（(](.*?)[）)]", term): ks.add(m)
    ks.update(p for p in re.split(r"[・／/]", base) if len(p) >= 3 and p != base)
    return {k for k in ks if len(k) >= 2}

no = 0
volatile = []
problems = []
for sid in ORDER:
    Q = load(f"{sid}_questions", "Q")
    H = load(f"{sid}_hints", "H") or []
    W = load(f"{sid}_words", "W") or []
    if H and len(H) != len(Q):
        problems.append(f"{sid}: ヒント{len(H)}件／問題{len(Q)}問")
    items = []
    for i, (topic, diff, q, c, a, e) in enumerate(Q, 1):
        tf = c == "tf"
        it = {"id": f"{sid}-{i:03d}", "subject": sid, "topic": topic, "level": diff, "type": "tf" if tf else "mc4",
              "question": q, "choices": ["○", "×"] if tf else c, "answer": a, "explanation": e}
        if i <= len(H): it["hint"] = H[i - 1]
        items.append(it)
    (ROOT / "app/assets/questions" / f"{sid}.json").write_text(json.dumps(items, ensure_ascii=False, indent=1), encoding="utf-8")
    topics = {it["topic"] for it in items}
    words, seen = [], set()
    for w in W:
        term, yomi, topic, meaning = w[0], w[1], w[2], w[3]
        table = w[4] if len(w) > 4 else None
        vol = len(w) > 5 and bool(w[5])
        if term in seen: problems.append(f"{sid}: 用語の重複 {term}")
        seen.add(term)
        if topic not in topics: problems.append(f"{sid}: 論点がない {term} → {topic}")
        ks = keys(term)
        hit = [it["id"] for it in items if any(k in it["question"] + "".join(it["choices"]) + it["explanation"] for k in ks)]
        if not hit:  # 用語が出てこなければ、同じ論点の問題で登録する
            hit = [it["id"] for it in items if it["topic"] == topic][:3]
        no += 1
        d = {"id": f"{sid}-w{len(words) + 1:03d}", "no": no, "s": sid, "tp": topic, "t": term, "y": yomi, "m": meaning, "q": hit}
        if table:
            d["cols"], d["rows"], d["head"] = table[0], table[1:], True
        words.append(d)
        if vol: volatile.append((sid, d))
    (ROOT / "app/assets/words" / f"{sid}.json").write_text(json.dumps(words, ensure_ascii=False, indent=1), encoding="utf-8")
    print(f"{sid}: 問題{len(items)} ヒント{len(H)} 用語{len(words)}（要確認{sum(1 for v in volatile if v[0] == sid)}）")
for p in problems: print("！", p)

if "--pdf" in sys.argv:
    h = lambda s: html.escape(str(s))
    rows = []
    for sid, d in volatile:
        tb = ""
        if d.get("cols"):
            tb = "<table class=t><tr>" + "".join(f"<th>{h(c)}</th>" for c in d["cols"]) + "</tr>" + "".join(
                "<tr>" + "".join(f"<td>{h(x)}</td>" for x in r) + "</tr>" for r in d["rows"]) + "</table>"
        rows.append(f'<tr><td class=id>No.{d["no"]:04d}<br><span>{SUBJ[sid]}<br>{h(d["tp"])}</span></td>'
                    f'<td><b>{h(d["t"])}</b>（{h(d["y"])}）<div>{h(d["m"])}</div>{tb}</td><td class=chk>□OK<br>□要修正</td></tr>')
    doc = f"""<!doctype html><html lang="ja"><head><meta charset="utf-8"><style>
@page{{size:A4;margin:12mm}} body{{font-family:"IPAGothic",sans-serif;font-size:9pt;color:#1d2340;line-height:1.55}}
h1{{font-size:15pt;margin:0 0 2mm}} p{{margin:0 0 3mm}} table{{border-collapse:collapse;width:100%}} tr{{page-break-inside:avoid}}
td{{border:1px solid #b8bde0;padding:2mm;vertical-align:top}} td.id{{width:24mm;font-size:8pt;font-weight:bold}} td.id span{{font-weight:normal;color:#555c80}}
td.chk{{width:16mm;font-size:8pt;color:#555c80}} table.t{{margin-top:1.5mm;font-size:8pt}} table.t th,table.t td{{border:1px solid #d0d4ee;padding:1mm 1.5mm}} table.t th{{background:#eef0fa}}
</style></head><body><h1>単語帳 要確認シート（法令・統計など、変わりやすい用語 {len(volatile)}語）</h1>
<p>Claudeが作成した用語の説明のうち、法令の数値・制度・統計など、改正や更新で変わりやすいものだけを集めました。内容が正しいか確認し、誤りがあれば「No.＋どこが違うか」をチャットで送ってください。</p>
<table>{''.join(rows)}</table></body></html>"""
    out = ROOT / "docs" / "verify_words.html"
    out.write_text(doc, encoding="utf-8")
    pdf = ROOT / "docs" / "要確認シート_単語帳.pdf"
    subprocess.run(["node", "-e", f"""const {{chromium}}=require('playwright');(async()=>{{const b=await chromium.launch();const p=await b.newPage();await p.goto('file://{out}');await p.pdf({{path:'{pdf}',format:'A4',displayHeaderFooter:true,headerTemplate:'<div></div>',footerTemplate:'<div style="font-size:7px;width:100%;text-align:center;color:#888"><span class=pageNumber></span>/<span class=totalPages></span></div>',margin:{{top:'12mm',bottom:'14mm',left:'12mm',right:'12mm'}}}});await b.close()}})()"""], check=True)
    out.unlink()
    print("PDF:", pdf)
