// v2.0 フェーズ②（成長）のモック：習熟度・進捗マップ・装備と街の6段階・称号
// mock/v2.html から読み込み、拠点と冒険の画面を差し替える
{
const TIER = ["木", "銅", "鉄", "鋼", "金", "伝説", "免除の証"];
const EX = new Set(); // 免除科目
const TC = ["#8b5a2b", "#c47a3a", "#8f949e", "#b9c8dc", "#f2c14e", "#b48cff", "#eaf6ff"]; // 段階ごとの金属色（最後は免除の証＝白銀）
const TL = ["#a8743e", "#e09a5a", "#b7bcc6", "#e6eef8", "#ffe39a", "#e3d2ff", "#ffffff"]; // ハイライト
// 1次7科目＝装備、2次4事例＝街の区画
const S1 = [
  { id: "fin", n: "財務・会計", slot: "剣" }, { id: "eco", n: "経済学・経済政策", slot: "盾" },
  { id: "mgt", n: "企業経営理論", slot: "鎧" }, { id: "ops", n: "運営管理", slot: "靴" },
  { id: "law", n: "経営法務", slot: "兜" }, { id: "it", n: "経営情報システム", slot: "魔法の書" },
  { id: "sme", n: "中小企業経営・政策", slot: "マント" }];
const S2 = [{ id: "c1", n: "事例I", slot: "役所" }, { id: "c2", n: "事例II", slot: "市場" }, { id: "c3", n: "事例III", slot: "工房" }, { id: "c4", n: "事例IV", slot: "銀行" }];
// 例の習熟度（%）
const M = { fin: 62, eco: 41, mgt: 33, ops: 18, law: 12, it: 26, sme: 9, c1: 8, c2: 0, c3: 0, c4: 20 };
// 科目ごとの論点（例：財務・会計）
const TOPICS = {
  fin: [["財務諸表", 100], ["減価償却", 100], ["簿記", 100], ["CF計算書", 80], ["経営分析", 75], ["原価計算", 60], ["CVP分析", 55], ["標準原価", 40], ["意思決定会計", 30], ["投資評価", 20], ["資本コスト", 0], ["企業価値", 0], ["デリバティブ", 0]],
  eco: [["国民経済計算", 100], ["消費と乗数", 80], ["IS-LM", 60], ["労働とインフレ", 30], ["国際経済", 20], ["消費者理論", 10], ["市場構造", 0], ["余剰分析", 0]]};
const TITLES = ["見習い受験生", "駆け出しの冒険者", "論点の探索者", "過去問の旅人", "数字の剣士", "理論の盾持ち", "市場の目利き", "工程の職人", "条文の守り手", "情報の魔導士", "白書の読み手", "1次の挑戦者", "1次の突破者", "事例の解読者", "与件文の狩人", "助言の達人", "80分の支配者", "2次の挑戦者", "合格の城の騎士", "中小企業診断士"];
const tier = p => Math.min(5, Math.floor(p / 20));
const avg = () => { const v = Object.keys(M).filter(k => !EX.has(k)).map(k => M[k]); if (!v.length) return 0; return Math.round(v.reduce((a, b) => a + b, 0) / v.length); };
const titleIdx = () => Math.min(19, Math.floor(avg() / 5));

// ---- 主人公（24×32ドット）を装備の段階で描く ----
function heroSvg(px) {
  const r = [];
  const R = (x, y, w, h, c) => r.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`);
  const t = id => EX.has(id) ? 6 : tier(M[id]);
  const K = "#141a33", SKIN = "#f5d6b4";
  // マント（後ろ）：長さと縁取りが段階で変わる
  const ct = t("sme"); R(6, 11, 12, 9 + ct * 2, TC[ct]); if (ct >= 4) { R(6, 11 + 9 + ct * 2 - 1, 12, 1, TL[ct]); }
  // 体と鎧
  const at = t("mgt"); R(8, 11, 8, 9, TC[at]); R(9, 12, 6, 1, TL[at]); if (at >= 2) { R(11, 13, 2, 5, TL[at]); } if (at >= 4) { R(7, 11, 2, 3, TL[at]); R(15, 11, 2, 3, TL[at]); }
  // 腕と脚
  R(6, 12, 2, 6, SKIN); R(16, 12, 2, 6, SKIN); R(9, 20, 2, 5, "#3f5fd1"); R(13, 20, 2, 5, "#3f5fd1");
  // 靴：段階で色、伝説は翼
  const bt = t("ops"); R(8, 25, 4, 3, TC[bt]); R(12, 25, 4, 3, TC[bt]); if (bt >= 3) { R(8, 25, 4, 1, TL[bt]); R(12, 25, 4, 1, TL[bt]); } if (bt === 5) { R(5, 24, 3, 2, "#fff"); R(16, 24, 3, 2, "#fff"); }
  // 顔
  R(9, 4, 6, 7, SKIN); R(10, 7, 1, 1, K); R(13, 7, 1, 1, K);
  // 兜：布 → 角や羽飾りへ
  const ht = t("law"); R(8, 2, 8, 3, TC[ht]); R(8, 5, 1, 3, TC[ht]); R(15, 5, 1, 3, TC[ht]); if (ht >= 2) { R(9, 2, 6, 1, TL[ht]); } if (ht >= 3) { R(11, 0, 2, 2, TC[ht]); } if (ht >= 4) { R(6, 1, 2, 3, TL[ht]); R(16, 1, 2, 3, TL[ht]); } if (ht === 5) { R(11, -1, 2, 1, "#fff"); }
  // 剣（右手）：段階で長くなる
  const st = t("fin"), L = 6 + st * 2; R(19, 14 - L, 2, L, TC[st]); R(19, 14 - L, 1, L, TL[st]); R(17, 14, 6, 1, st >= 4 ? "#f2c14e" : "#8b5a2b"); R(19, 15, 2, 3, "#5a3b22");
  // 盾（左手）：段階で大きく、紋章つき
  const shT = t("eco"), sw = 4 + shT, sh = 5 + shT; R(5 - sw + 2, 12, sw, sh, TC[shT]); R(5 - sw + 3, 13, sw - 2, 1, TL[shT]); if (shT >= 3) { R(5 - sw / 2 + 1, 14, 2, sh - 4, TL[shT]); }
  // 魔法の書（肩のそばに浮かぶ）
  const it = t("it"); R(18, 3, 5, 4, TC[it]); R(20, 3, 1, 4, TL[it]); if (it >= 4) { R(17, 2, 1, 1, "#fff"); R(23, 6, 1, 1, "#fff"); }
  const glow = [t("fin"), t("eco"), t("mgt"), t("ops"), t("law"), t("it"), t("sme")].includes(5);
  return `<svg viewBox="0 -2 26 32" width="${26 * px}" height="${32 * px}" shape-rendering="crispEdges" aria-label="主人公" style="${glow ? "filter:drop-shadow(0 0 6px #b48cff)" : ""}">${r.join("")}</svg>`;
}

// ---- 街（2次の4事例）を段階で描く：建物＋住人・屋台・旗・街灯 ----
function townSvg() {
  const r = [];
  const R = (x, y, w, h, c) => r.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`);
  const ts = S2.map(s => tier(M[s.id])), sum = ts.reduce((a, b) => a + b, 0);
  R(0, 0, 120, 44, "#2b2f6b"); R(0, 44, 120, 16, "#3d6b3a"); R(96, 6, 6, 6, "#f3efe0");
  for (let k = 0; k < 6; k++) R(9 + k * 19, 3 + (k * 7) % 9, 1, 1, "#f3efe0"); // 星
  R(0, 50, 120, 4, sum >= 8 ? "#8a8fa8" : "#7a5a36"); // 道：土 → 石畳
  if (sum >= 8) for (let x = 2; x < 120; x += 6) R(x, 51, 3, 1, "#a7acc0");
  const roof = ["#b5523b", "#3f5fd1", "#7a3fd1", "#2e8b57"];
  S2.forEach((s, i) => {
    const t = ts[i], x = 4 + i * 29, base = 44;
    if (t === 0) { r.push(`<polygon points="${x + 6},${base} ${x + 13},${base - 9} ${x + 20},${base}" fill="#c9a26b"/>`); R(x + 12, base - 4, 2, 4, "#3b2a1a"); return; }
    const h = [0, 11, 15, 19, 24, 29][t], w = [0, 12, 14, 16, 18, 20][t], bx = x + (25 - w) / 2;
    R(bx, base - h, w, h, t >= 3 ? "#c4c7d8" : "#c9a26b");
    if (t >= 3) for (let k = 0; k < w; k += 4) R(bx + k, base - h + 6, 2, 1, "#aeb2c6");
    R(bx - 1, base - h - 3, w + 2, 3, t >= 5 ? "#f2c14e" : roof[i]);
    R(bx + w / 2 - 2, base - 6, 4, 6, "#3b2a1a");
    for (let k = 0; k < Math.min(t + 1, 4); k++) R(bx + 2 + k * 4, base - h + 3, 2, 2, "#f2c14e");
    if (t >= 4) { R(bx - 1, base - h - 7, 2, h + 7, "#c4c7d8"); R(bx + w - 1, base - h - 7, 2, h + 7, "#c4c7d8"); }
    if (t >= 2) { R(bx + w / 2, base - h - 10, 1, 7, "#f3efe0"); R(bx + w / 2 + 1, base - h - 10, 4, 3, roof[i]); } // 旗
    if (t === 5) { R(bx - 2, base - h - 9, 2, 1, "#f2c14e"); R(bx + w, base - h - 9, 2, 1, "#f2c14e"); }
  });
  // 屋台：市場（事例II）の段階＋全体で増える
  const stalls = Math.min(5, ts[1] + Math.floor(sum / 6));
  const awn = ["#ff6b6b", "#5ec8f2", "#f2c14e", "#7ee08a", "#ff9f6b"];
  for (let k = 0; k < stalls; k++) { const x = 6 + k * 23; R(x, 46, 8, 3, "#8b5a2b"); R(x - 1, 44, 10, 2, awn[k]); for (let j = 0; j < 10; j += 2) R(x - 1 + j, 44, 1, 2, "#f3efe0"); }
  // 街灯
  const lamps = Math.min(6, Math.floor(sum / 3));
  for (let k = 0; k < lamps; k++) { const x = 15 + k * 19; R(x, 40, 1, 10, "#3b4683"); R(x - 1, 39, 3, 2, "#ffe39a"); }
  // 住人：合計の段階に応じて人数が増える（服の色がいろいろ）
  const people = Math.min(14, 1 + sum);
  const cloth = ["#ff6b6b", "#5ec8f2", "#f2c14e", "#7ee08a", "#b48cff", "#ff9f6b", "#f3efe0"];
  for (let k = 0; k < people; k++) { const x = 3 + ((k * 37) % 112), y = 53 + (k % 2) * 3; R(x, y - 4, 2, 2, "#f5d6b4"); R(x, y - 2, 2, 3, cloth[k % cloth.length]); }
  return `<svg viewBox="0 0 120 60" width="100%" shape-rendering="crispEdges" style="display:block;border:2px solid var(--line);border-radius:4px" aria-label="街">${r.join("")}</svg>`;
}


// ---- 魔物（12×10ドット・3種類） ----
const MON = {
  slime: ["....1111....", "..11222211..", ".1222222221.", "122322223221", "122332233221", "122222222221", "122244442221", "122222222221", ".1222222221.", "..11111111.."],
  bat: ["1..........1", "21........12", "221.1111.122", "222122221222", ".2222222222.", "..23322332..", "..22222222..", "...244442...", "....2222....", "....1..1...."],
  ghost: ["...111111...", "..12222221..", ".1222222221.", ".1233223321.", ".1222222221.", ".1222442221.", ".1222222221.", ".1222222221.", ".1212212121.", "..1.1..1.1.."]};
function monSvg(color, px, kind = "slime", attrs = "") {
  const pal = { 1: "#0c1024", 2: color, 3: "#fff", 4: "#0c1024" }; let r = "";
  MON[kind].forEach((row, y) => [...row].forEach((ch, x) => { if (pal[ch]) r += `<rect x="${x}" y="${y}" width="1.02" height="1.02" fill="${pal[ch]}"/>`; }));
  return `<svg viewBox="0 0 12 10" width="${12 * px}" height="${10 * px}" shape-rendering="crispEdges" aria-hidden="true" ${attrs}>${r}</svg>`;
}
const MON_COLOR = ["#7ee08a", "#5ec8f2", "#b48cff", "#ff9f6b", "#ff6b6b", "#c9a26b"];

const pct = p => `<div class="bar mp" style="margin-top:3px"><i style="width:${p}%"></i></div>`;
let advSubj = "fin";

window.vHomeP2 = function () {
  const ti = titleIdx(), next = TITLES[Math.min(19, ti + 1)], toNext = (ti + 1) * 5 - avg();
  return `
 <section class="win"><div class="row" style="align-items:flex-end;gap:14px">
   <div style="flex:none;background:linear-gradient(#2b2f6b 0 75%,#3d6b3a 75%);border:2px solid var(--line);border-radius:4px;padding:6px 10px">${heroSvg(5)}</div>
   <div style="flex:1"><div class="pix" style="font-size:16px">受験者　Lv 8 / 99</div>
     <div class="pix" style="color:var(--gold);font-size:14px;margin-top:2px">${TITLES[ti]}</div>
     <div class="muted">全科目の習熟 ${avg()}%　次の称号「${next}」まで あと${toNext}%</div>${pct(avg())}
     <div class="kv" style="margin-top:6px"><span>連続</span><b>23日</b><span>1次まで</span><b>244日</b></div></div></div></section>
 <section class="win"><h2>装備（1次の科目で進化）</h2>
   ${S1.map(s => { const ex = EX.has(s.id), t = ex ? 6 : tier(M[s.id]); return `<div class="quest"><span class="box ${ex ? "exbox" : ""}" style="background:${TC[t]};border-color:${TC[t]}"></span><span>${s.slot}<span class="muted">　${s.n}</span></span><span class="rw" ${ex ? 'style="color:#eaf6ff"' : ""}>${ex ? `免除の証の${s.slot}` : `${TIER[t]}の${s.slot}`}</span></div>`; }).join("")}
   <p class="muted" style="margin:6px 0 0">習熟度 0・20・40・60・80・100% で 木→銅→鉄→鋼→金→伝説 に進化</p></section>
 <section class="win"><h2>街（2次の事例で発展）</h2>${townSvg()}
   <div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;margin-top:8px">${S2.map(s => `<div style="text-align:center;font-size:12px"><b class="pix" style="font-weight:400">${s.slot}</b><div class="muted">${s.n}</div><div class="pix" style="color:var(--gold);font-size:11px">${["テント", "小屋", "木の家", "石の館", "城館", "黄金の殿堂"][tier(M[s.id])]}</div></div>`).join("")}</div></section>
 <section class="win"><h2>進化をためす（モック用）</h2><p class="muted" style="margin:0 0 6px">スライダーで習熟度を変えると、主人公と街がその場で変わります。</p>
   ${[...S1, ...S2].map(s => `<label style="display:grid;grid-template-columns:7em 1fr 3em;gap:8px;align-items:center;font-size:12px"><span>${s.slot}</span><input type="range" min="0" max="100" step="20" value="${M[s.id]}" data-m="${s.id}"><span class="pix">${M[s.id]}%</span></label>`).join("")}</section>`;
};

// ---- 科目ごとの地形（下から上へ登る進捗マップ） ----
const THEME = {
  fin: { name: "黄金の鉱山", sky: ["#3a2a1a", "#6b4a2a"], ground: "#5a4630", deco: "mine" },
  eco: { name: "川の流れる平原", sky: ["#1d3b5a", "#2e6b4a"], ground: "#3d7a3a", deco: "river" },
  mgt: { name: "城下町", sky: ["#2b2f6b", "#3a3f7a"], ground: "#4a5a3a", deco: "town" },
  ops: { name: "工房の谷", sky: ["#3a2f2a", "#5a4a3a"], ground: "#4a4038", deco: "gear" },
  law: { name: "白亜の神殿", sky: ["#2a3a5a", "#4a5a7a"], ground: "#6a7088", deco: "temple" },
  it: { name: "水晶の洞窟", sky: ["#1a1030", "#2a1a4a"], ground: "#2a2050", deco: "crystal" },
  sme: { name: "港町", sky: ["#1a3a5a", "#2a5a7a"], ground: "#c9b27a", deco: "sea" },
  c1: { name: "組織の塔", sky: ["#2a1a2a", "#4a2a3a"], ground: "#3a3040", deco: "tower" },
  c2: { name: "市場の塔", sky: ["#2a1a2a", "#4a2a3a"], ground: "#3a3040", deco: "tower" },
  c3: { name: "工程の塔", sky: ["#2a1a2a", "#4a2a3a"], ground: "#3a3040", deco: "tower" },
  c4: { name: "財宝の塔", sky: ["#2a1a2a", "#4a2a3a"], ground: "#3a3040", deco: "tower" }};
function mapSvg(id) {
  const list = (window.TOPICS_ALL && window.TOPICS_ALL[id]) || TOPICS.fin, th = THEME[id];
  const W = 360, step = 84, H = 150 + list.length * step;
  const pos = i => ({ x: W / 2 + Math.sin(i * 1.1) * 105, y: H - 70 - i * step }); // 下から上へ
  const g = [];
  g.push(`<defs><linearGradient id="sk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${th.sky[0]}"/><stop offset="1" stop-color="${th.sky[1]}"/></linearGradient></defs>`);
  g.push(`<rect width="${W}" height="${H}" fill="url(#sk)"/>`);
  // 地形の飾り（科目ごと）
  for (let k = 0; k < 18; k++) {
    const x = (k * 97) % W, y = 60 + ((k * 151) % (H - 120)), side = Math.abs(x - W / 2) > 70;
    if (!side) continue;
    const d = th.deco;
    if (d === "mine") g.push(`<polygon points="${x - 30},${y + 26} ${x},${y - 16} ${x + 30},${y + 26}" fill="#7a5a36"/><rect x="${x - 3}" y="${y + 6}" width="6" height="6" fill="#f2c14e"/>`);
    if (d === "river") g.push(`<circle cx="${x}" cy="${y}" r="12" fill="#2e8b57"/><rect x="${x - 2}" y="${y + 10}" width="4" height="8" fill="#5a3b22"/>`);
    if (d === "town") g.push(`<rect x="${x - 10}" y="${y - 8}" width="20" height="16" fill="#c9a26b"/><rect x="${x - 12}" y="${y - 12}" width="24" height="5" fill="#b5523b"/>`);
    if (d === "gear") g.push(`<circle cx="${x}" cy="${y}" r="11" fill="none" stroke="#8f949e" stroke-width="5" stroke-dasharray="4 3"/><rect x="${x + 14}" y="${y - 20}" width="6" height="24" fill="#5a4a3a"/>`);
    if (d === "temple") g.push(`<rect x="${x - 14}" y="${y - 14}" width="28" height="4" fill="#e6eef8"/>${[-10, -2, 6].map(o => `<rect x="${x + o}" y="${y - 10}" width="4" height="18" fill="#c4c7d8"/>`).join("")}`);
    if (d === "crystal") g.push(`<polygon points="${x - 6},${y + 14} ${x},${y - 14} ${x + 6},${y + 14}" fill="#b48cff"/><polygon points="${x + 6},${y + 14} ${x + 12},${y - 2} ${x + 16},${y + 14}" fill="#5ec8f2"/>`);
    if (d === "sea") g.push(`<rect x="${x - 18}" y="${y}" width="36" height="4" fill="#5ec8f2" opacity=".5"/><polygon points="${x - 8},${y - 2} ${x + 8},${y - 2} ${x + 5},${y + 4} ${x - 5},${y + 4}" fill="#8b5a2b"/><rect x="${x}" y="${y - 16}" width="2" height="14" fill="#f3efe0"/>`);
    if (d === "tower") g.push(`<rect x="${x - 8}" y="${y - 22}" width="16" height="40" fill="#4a4058"/><rect x="${x - 3}" y="${y - 14}" width="6" height="6" fill="#f2c14e"/>`);
  }
  if (th.deco === "river") g.push(`<path d="M${W - 30} ${H} C ${W - 120} ${H * 0.7}, 60 ${H * 0.5}, ${W - 40} 0" stroke="#5ec8f2" stroke-width="18" fill="none" opacity=".55"/>`);
  // 道
  const pts = list.map((_, i) => pos(i)), top = { x: W / 2, y: 60 };
  let dpath = `M${pts[0].x} ${H}`; pts.forEach(p => dpath += ` L${p.x} ${p.y}`); dpath += ` L${top.x} ${top.y}`;
  g.push(`<path d="${dpath}" stroke="${th.ground}" stroke-width="26" fill="none" stroke-linejoin="round" stroke-linecap="round"/><path d="${dpath}" stroke="#f3efe0" stroke-width="2" fill="none" stroke-dasharray="6 8" opacity=".35"/>`);
  // ボスの城（いちばん上）
  g.push(`<g transform="translate(${top.x - 34},${top.y - 54})"><rect x="8" y="20" width="52" height="34" fill="#3a1a24"/><rect x="0" y="8" width="16" height="46" fill="#4a2030"/><rect x="52" y="8" width="16" height="46" fill="#4a2030"/><rect x="28" y="36" width="12" height="18" fill="#0c1024"/><rect x="31" y="0" width="2" height="20" fill="#f3efe0"/><rect x="33" y="0" width="10" height="6" fill="#ff6b6b"/></g>`);
  g.push(`<text x="${top.x}" y="${top.y + 22}" text-anchor="middle" font-family="DotGothic16" font-size="13" fill="#ff6b6b" style="paint-order:stroke;stroke:#0c1024;stroke-width:4px">BOSS　10問中8問</text>`);
  // 論点のステージ
  let cur = list.findIndex(t => t[1] < 100); if (cur < 0) cur = list.length - 1;
  list.forEach((t, i) => {
    const p = pts[i], pr = t[1], r = 22, c = 2 * Math.PI * r, right = p.x < W / 2;
    const fill = pr === 100 ? "#f2c14e" : pr > 0 ? "#2a3466" : "#1a2042";
    g.push(`<circle cx="${p.x}" cy="${p.y}" r="${r + 5}" fill="#0c1024"/><circle cx="${p.x}" cy="${p.y}" r="${r}" fill="${fill}"/>`);
    if (pr > 0 && pr < 100) g.push(`<circle cx="${p.x}" cy="${p.y}" r="${r}" fill="none" stroke="#f2c14e" stroke-width="6" stroke-dasharray="${c * pr / 100} ${c}" transform="rotate(-90 ${p.x} ${p.y})"/>`);
    g.push(`<text x="${p.x}" y="${p.y + 5}" text-anchor="middle" font-family="DotGothic16" font-size="13" fill="${pr === 100 ? "#141a33" : "#f3efe0"}">${pr === 100 ? "★" : i + 1}</text>`);
    g.push(`<text x="${right ? p.x + 34 : p.x - 34}" y="${p.y - 2}" text-anchor="${right ? "start" : "end"}" font-family="M PLUS 1p" font-size="13" font-weight="700" fill="${pr ? "#f3efe0" : "#a7add0"}" style="paint-order:stroke;stroke:#0c1024;stroke-width:4px">${t[0]}</text><text x="${right ? p.x + 34 : p.x - 34}" y="${p.y + 15}" text-anchor="${right ? "start" : "end"}" font-family="DotGothic16" font-size="12" fill="#f2c14e" style="paint-order:stroke;stroke:#0c1024;stroke-width:4px">${pr}%</text>`);
  });
  // 論点ごとの魔物（道の外側の空き地。習熟100%で消える）
  list.forEach((t, i) => {
    if (t[1] >= 100) return;
    const p = pts[i], right = p.x < W / 2, mx = Math.max(6, Math.min(W - 42, right ? p.x - 74 : p.x + 38)), my = p.y - 48;
    const kind = ["slime", "bat", "ghost"][i % 3];
    g.push(`<g class="mapmon" transform="translate(${mx},${my})"><title>${t[0]}の魔物</title>${monSvg(MON_COLOR[i % MON_COLOR.length], 3, kind)}</g>`);
  });
  // 主人公（いま挑戦中の論点の上）
  const hp = pts[cur];
  g.push(`<g transform="translate(${hp.x - 13},${hp.y - 70})">${heroSvg(1.6).replace("<svg ", '<svg x="0" y="0" ')}</g>`);
  return `<svg viewBox="0 0 ${W} ${H}" width="100%" style="display:block;border:3px solid var(--line);border-radius:6px" aria-label="${th.name}の進捗マップ">${g.join("")}</svg>`;
}

window.vAdvP2 = function () {
  const all = [...S1, ...S2], s = all.find(x => x.id === advSubj), list = (window.TOPICS_ALL || {})[advSubj] || TOPICS.fin;
  const done = list.filter(t => t[1] === 100).length, t = tier(M[advSubj]), nextAt = Math.min(100, (t + 1) * 20);
  return `
 <div class="chips" style="margin-bottom:10px">${all.map(x => `<button class="chip" data-subj="${x.id}" aria-pressed="${advSubj === x.id}">${x.n.replace("・経済政策", "").replace("経営・政策", "")}</button>`).join("")}</div>
 <section class="win" style="margin-bottom:12px"><div class="row" style="justify-content:space-between"><b class="pix" style="font-weight:400;font-size:16px">${THEME[advSubj].name}<span class="muted">　${s.n}</span></b><span class="pix" style="color:var(--gold);font-size:22px">${M[advSubj]}%</span></div>
   ${pct(M[advSubj])}<div class="muted" style="margin-top:4px">論点 ${done} / ${list.length} クリア ・ ${TIER[t]}の${s.slot}（${nextAt}%で${TIER[Math.min(5, t + 1)]}の${s.slot}へ）</div></section>
 ${mapSvg(advSubj)}
 <p class="muted">論点をタップすると、その論点の問題でバトル（本実装）。下から登って、いちばん上の城でボス戦。</p>`;
};

window.P2 = { M, S1, S2, EX, avg: () => avg(), mon: (c, px, kind) => monSvg(c, px, kind), hero: px => heroSvg(px), setSubj: id => { advSubj = id; } };

// 画面ごとの操作を追加
const baseBind = window.bindExtra || (() => { });
window.bindExtra = function () {
  baseBind();
  document.querySelectorAll("[data-m]").forEach(el => el.oninput = () => { M[el.dataset.m] = +el.value; window.rerender(); });
  document.querySelectorAll("[data-subj]").forEach(b => b.onclick = () => { advSubj = b.dataset.subj; window.rerender(); });
};

// 進捗マップ用のスタイル
const css = document.createElement("style");
css.textContent = `
.exbox{box-shadow:0 0 6px #eaf6ff}
.path{display:flex;flex-direction:column;align-items:center;gap:14px;padding:10px 0 20px}
.node{position:relative;width:64px;height:64px;border-radius:50%;border:0;background:none;cursor:pointer;display:grid;place-items:center}
.node .ring{position:absolute;inset:0;border-radius:50%;background:conic-gradient(var(--gold) calc(var(--p)*1%),#0c1024 0);box-shadow:0 4px 0 #0a0d1f}
.node .ring::after{content:"";position:absolute;inset:7px;border-radius:50%;background:var(--panel2)}
.node.done .ring::after{background:var(--gold)}
.node.lock .ring::after{background:#1a2042}
.node.now .ring{animation:pulse 1.6s infinite}
.node .nlabel{position:absolute;left:74px;top:50%;transform:translateY(-50%);text-align:left;font-size:12px;white-space:nowrap;color:var(--ink)}
.node.lock .nlabel{color:var(--muted)}
.node.boss{width:84px;height:84px}
.node.boss .ring{background:var(--hp)}
.node.boss .ring::after{background:#3a1a24}
.node.boss .nlabel{left:94px}
@keyframes pulse{50%{box-shadow:0 4px 0 #0a0d1f,0 0 0 6px rgba(242,193,78,.25)}}`;
document.head.appendChild(css);
}
