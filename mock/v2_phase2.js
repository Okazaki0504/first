// v2.0 フェーズ②（成長）のモック：習熟度・進捗マップ・装備と街の6段階・称号
// mock/v2.html から読み込み、拠点と冒険の画面を差し替える
{
const TIER = ["木", "銅", "鉄", "鋼", "金", "伝説"];
const TC = ["#8b5a2b", "#c47a3a", "#8f949e", "#b9c8dc", "#f2c14e", "#b48cff"]; // 段階ごとの金属色
const TL = ["#a8743e", "#e09a5a", "#b7bcc6", "#e6eef8", "#ffe39a", "#e3d2ff"]; // ハイライト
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
const avg = () => { const v = Object.values(M); return Math.round(v.reduce((a, b) => a + b, 0) / v.length); };
const titleIdx = () => Math.min(19, Math.floor(avg() / 5));

// ---- 主人公（24×32ドット）を装備の段階で描く ----
function heroSvg(px) {
  const r = [];
  const R = (x, y, w, h, c) => r.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`);
  const t = id => tier(M[id]);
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

// ---- 街（2次の4事例）を段階で描く ----
function townSvg() {
  const r = [];
  const R = (x, y, w, h, c) => r.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`);
  R(0, 0, 96, 40, "#2b2f6b"); R(0, 40, 96, 14, "#3d6b3a"); R(76, 5, 5, 5, "#f3efe0");
  const roof = ["#b5523b", "#3f5fd1", "#7a3fd1", "#2e8b57"];
  S2.forEach((s, i) => {
    const t = tier(M[s.id]), x = 4 + i * 23, base = 40;
    if (t === 0) { r.push(`<polygon points="${x + 4},${base} ${x + 10},${base - 8} ${x + 16},${base}" fill="#c9a26b"/>`); return; } // テント
    const h = [0, 10, 14, 18, 22, 26][t], w = [0, 11, 12, 13, 14, 15][t], bx = x + (19 - w) / 2;
    R(bx, base - h, w, h, t >= 3 ? "#c4c7d8" : "#c9a26b");
    R(bx - 1, base - h - 3, w + 2, 3, t >= 4 ? "#f2c14e" : roof[i]);
    R(bx + w / 2 - 2, base - 5, 4, 5, "#3b2a1a");
    for (let k = 0; k < Math.min(t, 3); k++) R(bx + 2 + k * 4, base - h + 3, 2, 2, "#f2c14e");
    if (t >= 4) { R(bx - 1, base - h - 7, 2, h + 7, "#c4c7d8"); R(bx + w - 1, base - h - 7, 2, h + 7, "#c4c7d8"); if (t === 5) { R(bx - 1, base - h - 8, 2, 1, "#f2c14e"); R(bx + w - 1, base - h - 8, 2, 1, "#f2c14e"); } R(bx + w / 2, base - h - 9, 1, 6, "#f3efe0"); R(bx + w / 2 + 1, base - h - 9, 3, 2, roof[i]); }
  });
  return `<svg viewBox="0 0 96 54" width="100%" shape-rendering="crispEdges" style="display:block;border:2px solid var(--line);border-radius:4px" aria-label="街">${r.join("")}</svg>`;
}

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
   ${S1.map(s => { const t = tier(M[s.id]); return `<div class="quest"><span class="box" style="background:${TC[t]};border-color:${TC[t]}"></span><span>${s.slot}<span class="muted">　${s.n}</span></span><span class="rw">${TIER[t]}の${s.slot}</span></div>`; }).join("")}
   <p class="muted" style="margin:6px 0 0">習熟度 0・20・40・60・80・100% で 木→銅→鉄→鋼→金→伝説 に進化</p></section>
 <section class="win"><h2>街（2次の事例で発展）</h2>${townSvg()}
   <div style="display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:6px;margin-top:8px">${S2.map(s => `<div style="text-align:center;font-size:12px"><b class="pix" style="font-weight:400">${s.slot}</b><div class="muted">${s.n}</div><div class="pix" style="color:var(--gold);font-size:11px">${["テント", "小屋", "木の家", "石の館", "城館", "黄金の殿堂"][tier(M[s.id])]}</div></div>`).join("")}</div></section>
 <section class="win"><h2>進化をためす（モック用）</h2><p class="muted" style="margin:0 0 6px">スライダーで習熟度を変えると、主人公と街がその場で変わります。</p>
   ${[...S1, ...S2].map(s => `<label style="display:grid;grid-template-columns:7em 1fr 3em;gap:8px;align-items:center;font-size:12px"><span>${s.slot}</span><input type="range" min="0" max="100" step="20" value="${M[s.id]}" data-m="${s.id}"><span class="pix">${M[s.id]}%</span></label>`).join("")}</section>`;
};

window.vAdvP2 = function () {
  const list = TOPICS[advSubj] || TOPICS.fin, done = list.filter(t => t[1] === 100).length;
  const s = [...S1, ...S2].find(x => x.id === advSubj), t = tier(M[advSubj]);
  const nextAt = Math.min(100, (t + 1) * 20);
  return `
 <div class="chips" style="margin-bottom:10px">${S1.slice(0, 2).map(x => `<button class="chip" data-subj="${x.id}" aria-pressed="${advSubj === x.id}">${x.n}</button>`).join("")}<span class="muted" style="align-self:center">（例として2科目）</span></div>
 <section class="win"><div class="row" style="justify-content:space-between"><b class="pix" style="font-weight:400;font-size:16px">${s.n}</b><span class="pix" style="color:var(--gold);font-size:22px">${M[advSubj]}%</span></div>
   ${pct(M[advSubj])}<div class="muted" style="margin-top:4px">論点 ${done} / ${list.length} クリア ・ ${TIER[t]}の${s.slot}（${nextAt}%で${TIER[Math.min(5, t + 1)]}の${s.slot}に進化）</div></section>
 <div class="path">${list.map((tp, i) => { const st = tp[1] === 100 ? "done" : tp[1] > 0 ? "now" : "lock"; const off = [0, 40, 60, 40, 0, -40, -60, -40][i % 8];
   return `<button class="node ${st}" style="transform:translateX(${off}px)" aria-label="${tp[0]} ${tp[1]}%"><span class="ring" style="--p:${tp[1]}"></span><span class="nlabel">${tp[0]}<br><span class="pix">${tp[1]}%</span></span></button>`; }).join("")}
   <div class="node boss"><span class="ring" style="--p:0"></span><span class="nlabel">ボス<br><span class="pix">10問中8問</span></span></div></div>`;
};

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
