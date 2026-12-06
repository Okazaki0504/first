// v2.0 フェーズ③（冒険）のモック：ワールドマップ・マップの魔物・相棒シン（4段階）・短い演出・物語・チュートリアル
{
const $ = s => document.querySelector(s);
const M = window.P2.M, S1 = window.P2.S1, S2 = window.P2.S2;
const avg = () => { const v = Object.values(M); return Math.round(v.reduce((a, b) => a + b, 0) / v.length); };

// ---- ドット絵を図形から作る（図形を格子に塗り、外側に輪郭線をつける） ----
function raster(W, H, shapes, outline) {
  const g = Array.from({ length: H }, () => Array(W).fill(null));
  const inPoly = (x, y, p) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; } return c; };
  for (const s of shapes) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const px = x + 0.5, py = y + 0.5;
    const hit = s.e ? ((px - s.e[0]) / s.e[2]) ** 2 + ((py - s.e[1]) / s.e[3]) ** 2 <= 1 : s.p ? inPoly(px, py, s.p) : s.r ? (px >= s.r[0] && px < s.r[0] + s.r[2] && py >= s.r[1] && py < s.r[1] + s.r[3]) : false;
    if (hit) g[y][x] = s.c;
  }
  if (outline) { const o = g.map(r => r.slice()); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (!g[y][x] && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => g[y + dy] && g[y + dy][x + dx] && g[y + dy][x + dx] !== "skip")) o[y][x] = outline; return o; }
  return g;
}
const toSvg = (g, px, extra = "") => { const H = g.length, W = g[0].length; let r = ""; g.forEach((row, y) => row.forEach((c, x) => { if (c) r += `<rect x="${x}" y="${y}" width="1.02" height="1.02" fill="${c}"/>`; })); return `<svg viewBox="0 0 ${W} ${H}" width="${W * px}" height="${H * px}" shape-rendering="crispEdges" aria-hidden="true" ${extra}>${r}</svg>`; };

// ---- 相棒シン（オレンジの炎のドラゴン）：たまご → 幼竜 → 若竜 → 成竜 ----
const OR = "#ff8a3d", OR2 = "#d9612a", BEL = "#ffd9a8", HORN = "#fff1c9", K = "#141a33", WING = "#e8703a";
const shinStage = () => avg() >= 80 ? 3 : avg() >= 40 ? 2 : avg() >= 1 ? 1 : 0;
const SHIN_NAME = ["たまご", "幼竜", "若竜", "成竜"];
window.shinSvg = function (px = 4, stage = shinStage()) {
  let sh;
  if (stage === 0) sh = [{ e: [16, 20, 8, 10], c: "#fff1d6" }, { e: [13, 17, 2, 2], c: OR }, { e: [19, 22, 2.5, 2], c: OR }, { e: [15, 26, 2, 1.5], c: OR }];
  else {
    const s = [0, 0.75, 1, 1.25][stage], cx = 16, base = 30;
    sh = [];
    sh.push({ p: [[cx + 3 * s, base - 4 * s], [cx + 10 * s, base - 1 * s], [cx + 11 * s, base - 5 * s], [cx + 5 * s, base - 7 * s]], c: OR2 }); // しっぽ
    if (stage >= 2) sh.push({ p: [[cx + 10 * s, base - 5.5 * s], [cx + 12.5 * s, base - 7 * s], [cx + 11.5 * s, base - 3.5 * s]], c: "#ffcf4a" }); // しっぽの炎
    sh.push({ p: [[cx - 2 * s, base - 11 * s], [cx - 11 * s, base - 17 * s], [cx - 9 * s, base - 9 * s], [cx - 4 * s, base - 7 * s]], c: WING }); // 翼（左）
    sh.push({ p: [[cx + 2 * s, base - 11 * s], [cx + 11 * s, base - 17 * s], [cx + 9 * s, base - 9 * s], [cx + 4 * s, base - 7 * s]], c: WING }); // 翼（右）
    sh.push({ e: [cx, base - 6 * s, 5.5 * s, 5.5 * s], c: OR }); // 体
    sh.push({ e: [cx, base - 5 * s, 3.2 * s, 3.8 * s], c: BEL }); // おなか
    sh.push({ r: [cx - 4 * s, base - 1.5 * s, 2.5 * s, 1.5 * s], c: OR2 }, { r: [cx + 1.5 * s, base - 1.5 * s, 2.5 * s, 1.5 * s], c: OR2 }); // 足
    sh.push({ e: [cx, base - 14 * s, 5.5 * s, 4.6 * s], c: OR }); // 頭
    sh.push({ e: [cx, base - 12 * s, 3 * s, 1.8 * s], c: BEL }); // 口もと
    const hc = stage === 3 ? "#f2c14e" : HORN;
    sh.push({ p: [[cx - 4 * s, base - 17 * s], [cx - 5.5 * s, base - 21 * s], [cx - 2 * s, base - 18 * s]], c: hc }, { p: [[cx + 4 * s, base - 17 * s], [cx + 5.5 * s, base - 21 * s], [cx + 2 * s, base - 18 * s]], c: hc }); // 角
    sh.push({ r: [cx - 3 * s, base - 15.5 * s, 1.4, 2], c: K }, { r: [cx + 3 * s - 1.4, base - 15.5 * s, 1.4, 2], c: K }); // 目
    sh.push({ r: [cx - 3 * s, base - 15.5 * s, 0.7, 0.7], c: "#fff" }, { r: [cx + 3 * s - 1.4, base - 15.5 * s, 0.7, 0.7], c: "#fff" }); // 目の光
  }
  return toSvg(raster(32, 32, sh, K), px * 0.8, `aria-label="シン（${SHIN_NAME[stage]}）"`);
};

// ---- 演出（2〜3秒・タップで飛ばせる） ----
function movie(html, ms, done) {
  const o = document.createElement("div"); o.className = "movie"; o.innerHTML = html + `<div class="skip">タップでスキップ</div>`;
  document.body.appendChild(o);
  const end = () => { if (!o.isConnected) return; o.remove(); done && done(); };
  o.onclick = end; setTimeout(end, ms);
}
const mon = (c, px) => window.P2.mon(c, px);
window.introMovie = (name, color, done) => movie(`<div class="mv-bg"></div><div class="mv-mon">${mon(color, 10)}</div><div class="mv-box"><span class="pix">${name}</span> があらわれた！</div>`, 2400, done);
window.winMovie = (name, done) => movie(`<div class="mv-bg win"></div><div class="mv-hero">${window.P2.hero(5)}</div><div class="mv-shin">${shinSvg(5)}</div><div class="mv-box"><span class="pix">${name}</span> をたおした！<br><span style="color:var(--gold)">EXP +40 ・ GOLD +40</span></div>`, 2600, done);
function talk(lines, done) { // 会話（タップで次へ）
  let i = 0; const o = document.createElement("div"); o.className = "movie talk";
  const draw = () => { const [who, text] = lines[i]; o.innerHTML = `<div class="mv-bg"></div><div class="mv-face">${who === "シン" ? shinSvg(6) : who === "ボス" ? mon("#c9a26b", 9) : window.P2.hero(5)}</div><div class="mv-box"><div class="pix" style="color:var(--mp);font-size:13px">${who === "ボス" ? "簿記ゴーレム王" : who}</div>${text}<div class="next">▼ タップで次へ（${i + 1}/${lines.length}）</div></div>`; };
  draw(); document.body.appendChild(o);
  o.onclick = () => { i++; if (i >= lines.length) { o.remove(); done && done(); } else draw(); };
}
const STORY = {
  prologue: [["シン", "はじめまして！ ぼくはシン。中小企業の国を守る、見習いドラゴンだよ。"], ["シン", "この国はいま、「経営の悩み」という霧につつまれているんだ。"], ["シン", "霧を晴らせるのは、試験を越えた「中小企業診断士」だけ。いっしょに冒険しよう！"]],
  ch1: [["シン", "ここは1次の大陸。7つのダンジョンがあるよ。"], ["シン", "全部のボスを倒すと「1次試験の門」がひらくんだ。"], ["シン", "得意な科目からでいいからね。さあ、出発！"]],
  bossBefore: [["シン", "気をつけて！ 鉱山のいちばん奥に、ボスがいる！"], ["ボス", "……数字ヲ……間違エル者ハ……通サヌ……"], ["シン", "10問中8問正解で勝てるよ。ここまでの修行を信じて！"]],
  bossAfter: [["シン", "やったー！ 黄金の鉱山に光がもどったよ！"], ["シン", "剣がまた輝いた気がする。次の大陸へ進もう！"]]};
window.bossSequence = () => { movie(`<div class="mv-bg boss"></div><div class="warn">⚠ WARNING ⚠</div>`, 1800, () => talk(STORY.bossBefore, () => movie(`<div class="mv-bg boss"></div><div class="victory">VICTORY!<small>（モック：ボス戦は省略）</small></div>`, 2200, () => talk(STORY.bossAfter)))); };

// ---- ワールドマップ ----
const ICON = { fin: "⛏", eco: "〰", mgt: "▲", ops: "⚙", law: "▥", it: "◆", sme: "⚓" };
function worldSvg() {
  const W = 360, H = 980, g = [];
  g.push(`<rect width="${W}" height="${H}" fill="#1b4a7a"/>`); // 海
  for (let k = 0; k < 40; k++) g.push(`<rect x="${(k * 83) % W}" y="${(k * 131) % H}" width="10" height="2" fill="#5ec8f2" opacity=".35"/>`);
  g.push(`<path d="M20 980 C 10 820, 40 640, 120 600 C 220 560, 340 640, 350 760 C 360 880, 330 980, 330 980 Z" fill="#3d7a3a"/>`); // 1次の大陸
  g.push(`<path d="M40 560 C 20 420, 80 300, 180 290 C 290 280, 350 380, 330 470 C 310 540, 220 560, 40 560 Z" fill="#4a3a5a"/>`); // 2次の大陸
  g.push(`<path d="M110 250 C 100 160, 150 70, 200 70 C 260 70, 280 170, 260 250 Z" fill="#2a1a2a"/>`); // 城の島
  g.push(`<text x="26" y="972" font-family="DotGothic16" font-size="15" fill="#f3efe0">第1章　1次の大陸</text><text x="200" y="548" font-family="DotGothic16" font-size="15" fill="#f3efe0">第2章　2次の大陸</text><text x="128" y="268" font-family="DotGothic16" font-size="15" fill="#f3efe0">終章　合格の城</text>`);
  // 道
  g.push(`<path d="M190 975 L70 900 L180 900 L290 900 L290 790 L180 790 L70 790 L120 690 L220 630 L80 480 L190 500 L300 460 L200 380 L190 170" stroke="#c9a26b" stroke-width="7" fill="none" stroke-dasharray="2 6" stroke-linecap="round"/>`);
  return g.join("");
}
const NODES = [["fin", 70, 900], ["eco", 180, 900], ["mgt", 290, 900], ["ops", 290, 790], ["law", 180, 790], ["it", 70, 790], ["sme", 120, 690], ["c1", 80, 480], ["c2", 190, 500], ["c3", 300, 460], ["c4", 200, 380]];
window.vWorld = function () {
  const all = [...S1, ...S2], done1 = S1.every(s => M[s.id] >= 100), done2 = S2.every(s => M[s.id] >= 100);
  const nodes = NODES.map(([id, x, y]) => { const s = all.find(a => a.id === id), p = M[id], two = id.startsWith("c");
    return `<button class="wnode ${p >= 100 ? "clear" : ""}" data-subj="${id}" style="left:${x / 3.6}%;top:${y / 9.8}%"><span class="wic ${two ? "tower" : ""}">${two ? "♜" : ICON[id]}</span><span class="wl">${s.n.replace("・経済政策", "").replace("経営・政策", "")}<b>${p}%</b></span></button>`; }).join("");
  return `
 <section class="win" style="margin-bottom:12px"><div class="row" style="justify-content:space-between"><span class="pix" style="font-size:15px">合格の城まで</span><span class="pix" style="color:var(--gold);font-size:20px">1次まで244日</span></div>
  <div class="muted">全科目の習熟 ${avg()}%　・　好きな場所から挑戦できます</div></section>
 <div class="world"><svg viewBox="0 0 360 980" width="100%" style="display:block">${worldSvg()}</svg>${nodes}
  <button class="wnode gate ${done1 ? "" : "locked"}" style="left:61%;top:64.3%"><span class="wic">⛩</span><span class="wl">1次試験の門<b>${done1 ? "挑戦できる" : "7科目のボスで解放"}</b></span></button>
  <button class="wnode castle ${done2 ? "" : "locked"}" style="left:53%;top:17.3%"><span class="wic">♛</span><span class="wl">合格の城（ラスボス）<b>${done2 ? "挑戦できる" : "全科目のボスで解放"}</b></span></button>
  <div class="wshin" style="left:72%;top:95.5%">${shinSvg(3)}</div></div>
 <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:12px"><button class="btn ghost" id="story1">第1章の物語を見る</button><button class="btn ghost" id="bossDemo">ボス戦の演出を見る</button></div>`;
};

// ---- チュートリアル（体験型・シンが指し示す） ----
const TUT = [
  [null, "ようこそ！ ぼくはシン。いっしょに最初のバトルをやってみよう！"],
  ["#tabs [data-k=adv]", "まずは下の「冒険」をタップしてね。"],
  [".wnode[data-subj=fin]", "1次の大陸の「財務・会計」をタップ！"],
  ["[data-go=battle]", "論点を選んだら「バトル開始」！"],
  ["#hint", "わからないときは「ヒント」。ぼくがキーワードを教えるよ。"],
  [".choice", "答えを選んでみよう。"],
  ["#tabs [data-k=home]", "おつかれさま！「拠点」で、装備や街の成長を見られるよ。"],
  [null, "これで準備はばっちり。毎日少しずつ、いっしょに進もう！"]];
let tut = -1;
function tutDraw() {
  document.querySelectorAll(".spot,.tutbox").forEach(e => e.remove());
  if (document.querySelector(".movie")) return; // 演出の後に描き直す
  if (tut < 0 || tut >= TUT.length) { tut = -1; return; }
  const [sel, text] = TUT[tut], el = sel && $(sel);
  if (el) el.scrollIntoView({ block: "center" });
  if (el) { const r = el.getBoundingClientRect(), sp = document.createElement("div"); sp.className = "spot"; Object.assign(sp.style, { left: r.left - 6 + "px", top: r.top - 6 + "px", width: r.width + 12 + "px", height: r.height + 12 + "px" }); document.body.appendChild(sp); }
  const box = document.createElement("div"); box.className = "tutbox";
  box.innerHTML = `${shinSvg(4)}<div><div class="pix" style="color:var(--mp)">シン</div>${text}<div class="row" style="gap:8px;margin-top:6px">${el ? "" : `<button class="btn sm" id="tutNext">${tut === TUT.length - 1 ? "はじめる" : "つぎへ"}</button>`}<button class="btn ghost sm" id="tutSkip">スキップ</button></div></div>`;
  if (el && el.getBoundingClientRect().top > innerHeight / 2) box.style.top = "calc(env(safe-area-inset-top,0px) + 70px)"; else box.style.bottom = "calc(env(safe-area-inset-bottom,0px) + 80px)";
  document.body.appendChild(box);
  const n = $("#tutNext"); if (n) n.onclick = () => { tut++; tutDraw(); };
  $("#tutSkip").onclick = () => { tut = -1; tutDraw(); };
}
document.addEventListener("click", e => { if (tut < 0) return; const sel = TUT[tut][0]; if (sel && e.target.closest(sel)) setTimeout(() => { tut++; tutDraw(); }, 450); }, true);
window.startTutorial = () => { tut = 0; worldMode = true; tutDraw(); };

// ---- 画面のつなぎ込み ----
let worldMode = true;
const advP2 = window.vAdvP2;
window.vAdvP2 = function () { return worldMode ? window.vWorld() : `<button class="btn ghost sm" id="toWorld" style="margin-bottom:10px">← ワールドマップ</button>` + advP2() + `<button class="btn" data-go="battle" style="margin-top:10px">いま挑戦中の論点でバトル開始</button>`; };
const homeP2 = window.vHomeP2;
window.vHomeP2 = function () { return `<section class="win"><div class="row" style="gap:12px"><div style="flex:none">${shinSvg(4)}</div><div><div class="pix" style="color:var(--mp)">シン（${SHIN_NAME[shinStage()]}）</div><div style="font-size:13px">今日も1問からいこう！ 連続23日、すごいよ！</div><button class="btn sm" id="tutStart" style="margin-top:6px">チュートリアルを試す（モック）</button></div></div><div class="muted" style="margin-top:6px">シンは全科目の習熟度で育ちます：たまご→幼竜（1%〜）→若竜（40%〜）→成竜（80%〜）</div><div class="row" style="justify-content:space-around;margin-top:6px">${[0, 1, 2, 3].map(s => `<div style="text-align:center">${shinSvg(2.4, s)}<div class="muted">${SHIN_NAME[s]}</div></div>`).join("")}</div></section>` + homeP2(); };
const prevBind = window.bindExtra;
window.bindExtra = function () {
  prevBind && prevBind();
  document.querySelectorAll(".wnode[data-subj]").forEach(b => b.onclick = () => { window.P2.setSubj(b.dataset.subj); worldMode = false; window.rerender(); scrollTo(0, 0); });
  const tw = $("#toWorld"); if (tw) tw.onclick = () => { worldMode = true; window.rerender(); };
  const s1 = $("#story1"); if (s1) s1.onclick = () => talk(STORY.ch1);
  const bd = $("#bossDemo"); if (bd) bd.onclick = () => window.bossSequence();
  const ts = $("#tutStart"); if (ts) ts.onclick = () => window.startTutorial();
  document.querySelectorAll(".boss-hit").forEach(b => b.onclick = () => window.bossSequence());
  // バトル開始・撃破の演出
  document.querySelectorAll("[data-go=battle]").forEach(b => { const orig = b.onclick; b.onclick = () => window.introMovie("簿記ゴーレム", "#c9a26b", () => { orig && orig(); if (tut >= 0) tutDraw(); }); });
  document.querySelectorAll("[data-go=next]").forEach(b => { const orig = b.onclick; const ok = document.querySelector(".choice.right") && !document.querySelector(".choice.wrong"); b.onclick = () => ok ? window.winMovie("簿記ゴーレム", orig) : orig && orig(); });
  if (tut >= 0) setTimeout(tutDraw, 50);
};
window.rerender();
// 初回は序章の物語（モックでは毎回）
setTimeout(() => talk(STORY.prologue), 400);

const css = document.createElement("style");
css.textContent = `
.world{position:relative;border:3px solid var(--line);border-radius:6px;overflow:hidden}
.wnode{position:absolute;transform:translate(-50%,-50%);background:none;border:0;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:2px;color:var(--ink);padding:0}
.wic{display:grid;place-items:center;width:40px;height:40px;border-radius:50%;background:#2a3466;border:3px solid var(--line);font-size:20px;box-shadow:0 3px 0 #0c1024}
.wic.tower{border-radius:6px;background:#4a2a3a}
.wnode.clear .wic{background:var(--gold);color:var(--night)}
.wl{font-size:11px;font-weight:700;text-align:center;line-height:1.25;text-shadow:0 0 3px #0c1024,0 0 3px #0c1024;white-space:nowrap}
.wl b{display:block;font:11px var(--px);color:var(--gold)}
.wnode.gate .wic,.wnode.castle .wic{width:52px;height:52px;font-size:26px;background:#3a1a24;border-color:var(--hp)}
.wnode.locked{opacity:.75}
.wshin{position:absolute;transform:translate(-50%,-50%);animation:bob 1.6s ease-in-out infinite}
@keyframes bob{50%{transform:translate(-50%,-58%)}}
.movie{position:fixed;inset:0;z-index:20;display:grid;place-items:center;cursor:pointer}
.mv-bg{position:absolute;inset:0;background:radial-gradient(circle at 50% 40%,#3a3f8a,#0c1024 70%)}
.mv-bg.win{background:radial-gradient(circle at 50% 40%,#6b5a1a,#0c1024 70%)}
.mv-bg.boss{background:radial-gradient(circle at 50% 40%,#5a1a2a,#0c1024 70%)}
.mv-mon{position:relative;animation:enter .6s cubic-bezier(.2,1.4,.4,1) both}
@keyframes enter{from{transform:translateX(120vw)}}
.mv-hero,.mv-shin{position:absolute;top:30%;animation:jump .6s ease-in-out 3}
.mv-hero{left:28%}.mv-shin{left:56%;animation-delay:.15s}
@keyframes jump{50%{transform:translateY(-24px)}}
.mv-face{position:relative;margin-bottom:30vh}
.mv-box{position:absolute;left:16px;right:16px;bottom:calc(env(safe-area-inset-bottom,0px) + 40px);max-width:400px;margin:auto;background:var(--panel);border:3px solid var(--line);border-radius:6px;padding:12px 14px;font:16px/1.7 var(--px);text-align:left}
.mv-box .next{font-size:11px;color:var(--muted);text-align:right}
.skip{position:absolute;top:calc(env(safe-area-inset-top,0px) + 14px);right:16px;font:12px var(--px);color:var(--muted)}
.warn{position:relative;font:40px var(--px);color:var(--hp);text-shadow:0 0 16px var(--hp);animation:blink .4s steps(2) 4}
@keyframes blink{50%{opacity:.2}}
.victory{position:relative;font:42px var(--px);color:var(--gold);text-shadow:0 0 18px var(--gold);text-align:center}
.victory small{display:block;font-size:13px;color:var(--ink)}
.spot{position:fixed;z-index:30;border-radius:10px;box-shadow:0 0 0 9999px rgba(8,10,25,.72);border:3px solid var(--gold);pointer-events:none;animation:pulse2 1.2s infinite}
@keyframes pulse2{50%{border-color:#fff}}
.tutbox{position:fixed;left:16px;right:16px;max-width:400px;margin:auto;z-index:31;display:grid;grid-template-columns:auto 1fr;gap:10px;align-items:center;background:var(--panel);border:3px solid var(--mp);border-radius:8px;padding:10px 12px;font-size:14px}`;
document.head.appendChild(css);
}
