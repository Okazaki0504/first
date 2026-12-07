// v2.0 フェーズ③：ワールドマップ（タイル風のドット絵。絵柄・配置はすべてオリジナル）
{
const T = 12, COLS = 30, ROWS = 82, W = T * COLS, H = T * ROWS;
// ---- 乱数・ノイズ（毎回同じ地形になるよう固定） ----
const hash = (x, y) => { const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return s - Math.floor(s); };
const sm = t => t * t * (3 - 2 * t);
const vn = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), xf = sm(x - xi), yf = sm(y - yi);
  const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
  return a + (b - a) * xf + (c - a) * yf + (a - b - c + d) * xf * yf; };
const fbm = (x, y) => 0.6 * vn(x * 0.2, y * 0.2) + 0.4 * vn(x * 0.45 + 7, y * 0.45 + 3);

// ---- 大陸・島（地域ごとに色を変える） ----
const REG = [
  { id: 1, cx: 15, cy: 66.5, rx: 14.5, ry: 14 },   // 1次の大陸
  { id: 2, cx: 15, cy: 37.5, rx: 14, ry: 10.5 },   // 2次の大陸
  { id: 3, cx: 15, cy: 11.5, rx: 8, ry: 8.5 }];    // 合格の城の島
const PAL = {
  1: { g: "#5cae48", gd: "#4b963a", tr: "#2f6b2a", trh: "#4f9a3c", mt: "#9a7448", md: "#74552f", sn: "#f3efe0", rd: "#dcbd7c", rdd: "#c2a160" },
  2: { g: "#8aa54a", gd: "#738d3a", tr: "#b5523b", trh: "#e08a4a", mt: "#8f949e", md: "#686d78", sn: "#f3efe0", rd: "#d8c08a", rdd: "#bba46c" },
  3: { g: "#4a3a52", gd: "#3a2c42", tr: "#241a2a", trh: "#3e2e44", mt: "#5a3a4a", md: "#3a2430", sn: "#ff7a3a", rd: "#7a6a6a", rdd: "#5a4a4a" }};
const map = Array.from({ length: ROWS }, () => Array(COLS).fill(null));
const regOf = Array.from({ length: ROWS }, () => Array(COLS).fill(0));
for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
  for (const r of REG) {
    const d = ((x + 0.5 - r.cx) / r.rx) ** 2 + ((y + 0.5 - r.cy) / r.ry) ** 2 + (fbm(x * 1.3 + r.id * 40, y * 1.3) - 0.5) * 0.9;
    if (d < 1) { regOf[y][x] = r.id; const e = fbm(x + r.id * 13, y);
      map[y][x] = e > (r.id === 2 ? 0.62 : 0.66) ? "mt" : e > 0.5 ? "tr" : "g"; }
  }
  if (!map[y][x]) map[y][x] = "sea";
}
const isLand = (x, y) => y >= 0 && y < ROWS && x >= 0 && x < COLS && map[y][x] !== "sea" && map[y][x] !== "sh";
// 砂浜と浅瀬
for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
  const nb = [[1, 0], [-1, 0], [0, 1], [0, -1]];
  if (map[y][x] === "sea" && nb.some(([a, b]) => isLand(x + a, y + b))) map[y][x] = "sh";
}
for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++)
  if (map[y][x] === "g" && regOf[y][x] !== 3 && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => map[y + b] && map[y + b][x + a] === "sh")) map[y][x] = "sd";
// 川（1次の大陸：北の山から南西の海へ）
const line = (pts, f) => { for (let i = 0; i < pts.length - 1; i++) { let [x, y] = pts[i]; const [x2, y2] = pts[i + 1];
  while (x !== x2) { f(x, y); x += Math.sign(x2 - x); } while (y !== y2) { f(x, y); y += Math.sign(y2 - y); } f(x, y); } };
line([[27, 58], [21, 58], [21, 66], [10, 66], [10, 76], [3, 76], [3, 80]], (x, y) => { if (regOf[y][x] === 1) map[y][x] = "rv"; });
// 溶岩の川（城の島）
line([[8, 16], [11, 16], [11, 19]], (x, y) => { if (regOf[y][x] === 3) map[y][x] = "lv"; });
line([[22, 15], [19, 15], [19, 19]], (x, y) => { if (regOf[y][x] === 3) map[y][x] = "lv"; });

// ---- 名所（タイル座標）と道 ----
const NODES = {
  start: [15, 78], fin: [5, 72], eco: [14, 71], mgt: [24, 73], ops: [24, 62], law: [15, 61], it: [6, 61], sme: [9, 54], gate: [20, 54],
  c1: [7, 43], c2: [21, 42], c3: [23, 33], c4: [8, 33], castle: [15, 9]};
const ROUTE = [[15, 78], [15, 74], [5, 74], [5, 72], [5, 74], [14, 74], [14, 71], [14, 74], [24, 74], [24, 73], [24, 64], [24, 62], [24, 64], [15, 64], [15, 61],
  [15, 64], [6, 64], [6, 61], [6, 57], [9, 57], [9, 54], [9, 57], [20, 57], [20, 54], [20, 46], [7, 46], [7, 43], [7, 46], [21, 46], [21, 42], [21, 38], [23, 38], [23, 33],
  [23, 36], [8, 36], [8, 33], [8, 36], [15, 36], [15, 13], [15, 9]];
line(ROUTE, (x, y) => { const t = map[y][x]; map[y][x] = (t === "sea" || t === "sh" || t === "rv" || t === "lv") ? "br" : "rd"; });
for (const [x, y] of Object.values(NODES)) for (let dy = -2; dy <= 0; dy++) for (let dx = -1; dx <= 1; dx++) {
  const t = map[y + dy] && map[y + dy][x + dx]; if (t === "mt" || t === "tr") map[y + dy][x + dx] = "g"; }

// ---- タイルを描く（1ドット＝2） ----
function tiles() {
  const r = []; const R = (x, y, w, h, c) => r.push(`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="${c}"/>`);
  for (let y = 0; y < ROWS; y++) for (let x = 0; x < COLS; x++) {
    const X = x * T, Y = y * T, t = map[y][x], p = PAL[regOf[y][x] || 1], h1 = hash(x, y), h2 = hash(y, x);
    const grass = () => { R(X, Y, T, T, p.g); R(X + 2 + Math.floor(h1 * 4) * 2, Y + 2 + Math.floor(h2 * 3) * 2, 2, 2, p.gd); if (h1 > .5) R(X + Math.floor(h2 * 5) * 2, Y + 8, 2, 2, p.gd); };
    if (t === "sea") { R(X, Y, T, T, "#24589c"); if (h1 > 0.72) R(X + 2, Y + 4 + Math.floor(h2 * 3) * 2, 6, 2, "#3d76bd"); }
    else if (t === "sh") { R(X, Y, T, T, "#3a82c6"); if (h1 > 0.5) R(X + 2 + Math.floor(h2 * 2) * 2, Y + 4, 6, 2, "#7bb6ea"); }
    else if (t === "sd") { R(X, Y, T, T, regOf[y][x] === 2 ? "#d8c890" : "#e6d496"); R(X + Math.floor(h1 * 5) * 2, Y + Math.floor(h2 * 5) * 2, 2, 2, "#c9b272"); }
    else if (t === "g") grass();
    else if (t === "tr") { grass(); R(X + 3, Y, 6, 2, p.tr); R(X + 1, Y + 2, 10, 6, p.tr); R(X + 3, Y + 8, 6, 1, p.tr); R(X + 3, Y + 2, 3, 3, p.trh); R(X + 5, Y + 8, 2, 4, "#5a3b22"); }
    else if (t === "mt") { grass(); for (let k = 0; k < 6; k++) { const hw = k + 1; R(X + 6 - hw, Y + k * 2, hw, 2, p.mt); R(X + 6, Y + k * 2, hw, 2, p.md); }
      if (fbm(x + regOf[y][x] * 13, y) > 0.72) { R(X + 5, Y, 2, 2, p.sn); R(X + 4, Y + 2, 4, 2, p.sn); } }
    else if (t === "rv") { R(X, Y, T, T, "#3a82c6"); R(X + 2 + Math.floor(h1 * 3) * 2, Y + 2 + Math.floor(h2 * 4) * 2, 4, 2, "#9ccbf2"); }
    else if (t === "lv") { R(X, Y, T, T, "#c43a1a"); R(X + 2 + Math.floor(h1 * 4) * 2, Y + 2 + Math.floor(h2 * 4) * 2, 4, 2, "#ffb347"); }
    else if (t === "rd") { grass(); R(X + 1, Y + 1, 10, 10, p.rd); R(X + 2 + Math.floor(h1 * 3) * 2, Y + 3 + Math.floor(h2 * 3) * 2, 2, 2, p.rdd); }
    else if (t === "br") { R(X, Y, T, T, regOf[y][x] === 3 ? "#c43a1a" : "#3a82c6"); R(X + 1, Y, 10, T, "#9a6a3a"); for (let k = 0; k < 4; k++) R(X + 1, Y + k * 3, 10, 1, "#5a3b22"); R(X, Y, 1, T, "#5a3b22"); R(X + 11, Y, 1, T, "#5a3b22"); }
  }
  return r.join("");
}

// ---- 名所のドット絵（中心 cx、地面 by に置く） ----
function landmark(id, cx, by, cleared, locked, exempt) {
  const r = []; const R = (x, y, w, h, c) => r.push(`<rect x="${cx + x}" y="${by + y}" width="${w}" height="${h}" fill="${c}"/>`);
  const K = "#141a33";
  const house = (x, roof) => { R(x - 1, -12, 14, 2, K); R(x, -14, 12, 4, roof); R(x + 2, -16, 8, 2, roof); R(x, -10, 12, 10, "#f3efe0"); R(x, -10, 12, 1, "#c4c7d8"); R(x + 4, -6, 4, 6, "#5a3b22"); R(x + 9, -8, 2, 2, "#5ec8f2"); };
  const tower = (col, top) => { R(-8, -40, 16, 40, K); R(-7, -39, 14, 39, col); R(-7, -39, 3, 39, "#ffffff22"); R(-9, -44, 18, 6, K); R(-8, -43, 16, 4, col);
    for (let k = -8; k < 8; k += 4) R(k, -46, 2, 3, col); R(-2, -32, 4, 5, "#f2c14e"); R(-2, -20, 4, 5, "#f2c14e"); R(-3, -8, 6, 8, "#3a1a24"); R(0, -56, 1, 10, "#c4c7d8"); R(1, -56, 7, 4, top); };
  switch (id) {
    case "start": house(-15, "#b5523b"); house(2, "#3f5fd1"); R(-2, -4, 2, 4, "#8b5a2b"); break;
    case "fin": for (let k = 0; k < 10; k++) { R(-20 + k * 2, -k * 3 - 3, 40 - k * 4, 3, k % 2 ? "#8a6a44" : "#9a7448"); }
      R(-7, -14, 14, 14, K); R(-6, -13, 12, 13, "#1a1020"); R(-8, -16, 16, 3, "#5a3b22"); R(-8, -16, 3, 16, "#5a3b22"); R(5, -16, 3, 16, "#5a3b22");
      R(-4, -4, 3, 2, "#f2c14e"); R(2, -7, 2, 2, "#f2c14e"); R(10, -6, 4, 3, "#f2c14e"); R(-14, -3, 3, 2, "#ffe39a"); break;
    case "eco": house(-16, "#b5523b"); R(4, -30, 8, 30, K); R(5, -29, 6, 29, "#e6d6b0"); R(6, -10, 4, 10, "#5a3b22");
      R(7, -44, 2, 28, "#8b5a2b"); R(-6, -31, 28, 2, "#8b5a2b"); R(7, -44, 2, 2, "#f3efe0"); R(-6, -33, 6, 6, "#f3efe0"); R(16, -31, 6, 6, "#f3efe0"); R(7, -22, 2, 6, "#f3efe0"); R(5, -33, 6, 4, K); break;
    case "mgt": R(-22, -18, 44, 18, K); R(-21, -17, 42, 17, "#b9b2a3"); for (let k = -21; k < 21; k += 6) R(k, -21, 4, 4, "#b9b2a3");
      [-22, 14].forEach(x => { R(x, -30, 10, 30, K); R(x + 1, -29, 8, 29, "#d2ccbf"); R(x - 1, -36, 12, 7, "#3f5fd1"); R(x + 2, -40, 6, 4, "#3f5fd1"); R(x + 4, -22, 2, 4, K); });
      R(-6, -12, 12, 12, "#5a3b22"); R(-6, -14, 12, 2, K); R(-2, -46, 1, 26, "#c4c7d8"); R(-1, -46, 8, 5, "#ff6b6b"); R(-8, -30, 16, 12, "#c9c2b3"); R(-10, -34, 20, 5, "#3f5fd1"); break;
    case "ops": R(-18, -16, 30, 16, K); R(-17, -15, 28, 15, "#8b5a2b"); R(-19, -20, 32, 5, "#5a4a3a"); R(4, -34, 6, 18, "#5a4a3a");
      R(2, -44, 8, 6, "#c4c7d8"); R(8, -52, 10, 6, "#dde0ea"); R(14, -60, 8, 6, "#eef0f6"); R(-12, -10, 6, 6, "#f2c14e"); R(-2, -10, 6, 10, "#3a2a1a");
      R(14, -12, 12, 12, "#8f949e"); R(18, -8, 4, 4, K); R(12, -8, 2, 4, "#8f949e"); R(26, -8, 2, 4, "#8f949e"); R(18, -14, 4, 2, "#8f949e"); R(18, 0, 4, 2, "#8f949e"); break;
    case "law": R(-22, -4, 44, 4, "#c4c7d8"); R(-19, -8, 38, 4, "#e6eef8"); for (let k = -16; k <= 12; k += 7) { R(k, -26, 4, 18, "#f3f6fb"); R(k + 3, -26, 1, 18, "#c4c7d8"); }
      R(-20, -30, 40, 4, "#e6eef8"); for (let k = 0; k < 5; k++) R(-18 + k * 4, -34 - k * 2, 36 - k * 8, 2, "#f3f6fb"); R(-1, -40, 2, 4, "#f2c14e"); break;
    case "it": for (let k = 0; k < 8; k++) R(-20 + k * 2, -k * 3 - 3, 40 - k * 4, 3, k % 2 ? "#4a4a5e" : "#5a5a70");
      R(-6, -12, 12, 12, "#0c0a1a"); [[-16, "#b48cff", 14], [-11, "#5ec8f2", 10], [12, "#b48cff", 12], [17, "#5ec8f2", 8], [-2, "#e3d2ff", 6]].forEach(([x, c, h]) => { R(x - 2, -h, 4, h, c); R(x - 1, -h - 2, 2, 2, c); R(x - 1, -h, 1, h, "#ffffff66"); }); break;
    case "sme": R(-22, -2, 30, 4, "#8b5a2b"); for (let k = -20; k < 8; k += 6) R(k, -2, 2, 8, "#5a3b22");
      R(10, -34, 10, 34, K); for (let k = 0; k < 4; k++) R(11, -33 + k * 8, 8, 4, k % 2 ? "#ff6b6b" : "#f3efe0"), R(11, -29 + k * 8, 8, 4, k % 2 ? "#f3efe0" : "#ff6b6b");
      R(9, -40, 12, 6, K); R(11, -39, 8, 4, "#ffe39a"); R(13, -44, 4, 4, "#ff6b6b"); R(-24, -8, 18, 5, "#8b5a2b"); R(-22, -3, 14, 2, "#5a3b22"); R(-16, -28, 2, 20, "#5a3b22"); R(-14, -26, 10, 14, "#f3efe0"); break;
    case "c1": tower("#6b6fae", "#5ec8f2"); break;
    case "c2": tower("#b5523b", "#f2c14e"); break;
    case "c3": tower("#8f949e", "#7ee08a"); break;
    case "c4": tower("#c9a26b", "#ffe39a"); R(-6, -50, 12, 4, "#f2c14e"); break;
    case "gate": R(-24, -36, 12, 36, K); R(12, -36, 12, 36, K); R(-23, -35, 10, 35, "#9aa0ae"); R(13, -35, 10, 35, "#9aa0ae");
      R(-26, -44, 52, 9, K); R(-25, -43, 50, 7, "#b9bfcc"); R(-12, -34, 24, 34, "#5a3b22"); R(-1, -34, 2, 34, K); R(-6, -18, 2, 2, "#f2c14e"); R(4, -18, 2, 2, "#f2c14e");
      R(-4, -42, 8, 5, "#f2c14e"); if (locked) { for (let k = 0; k < 8; k++) { R(-12 + k * 3, -30 + k * 3, 3, 3, "#dfe3ec"); R(9 - k * 3, -30 + k * 3, 3, 3, "#dfe3ec"); } R(-4, -16, 8, 7, "#f2c14e"); R(-2, -20, 4, 4, "none"); } break;
    case "castle": R(-44, -40, 88, 40, K); R(-43, -39, 86, 39, "#3a1a24"); for (let k = -43; k < 43; k += 8) R(k, -44, 5, 5, "#3a1a24");
      [-44, -12, 22].forEach((x, i) => { const hgt = i === 1 ? 74 : 58; R(x - 1, -hgt, i === 1 ? 26 : 24, hgt, K); R(x, -hgt + 1, i === 1 ? 24 : 22, hgt, "#4a2030"); R(x - 2, -hgt - 6, i === 1 ? 28 : 26, 7, "#6a2a3a");
        R(x + (i === 1 ? 10 : 9), -hgt - 18, 4, 12, "#6a2a3a"); R(x + (i === 1 ? 12 : 11), -hgt - 26, 1, 8, "#c4c7d8"); R(x + (i === 1 ? 13 : 12), -hgt - 26, 7, 4, "#ff6b6b");
        for (let k = 0; k < 3; k++) R(x + 8, -hgt + 12 + k * 14, 6, 6, "#ff6b6b"); });
      R(-8, -20, 16, 20, "#1a0a12"); R(-8, -22, 16, 2, K); if (locked) R(-3, -14, 6, 5, "#f2c14e"); break;
  }
  if (exempt) { R(14, -52, 1, 18, "#ffffff"); R(15, -52, 10, 6, "#eaf6ff"); R(17, -50, 6, 2, "#9fb8d8"); r.push(`<circle cx="${cx}" cy="${by - 20}" r="26" fill="#eaf6ff" opacity=".18"/>`); }
  else if (cleared) { R(14, -48, 1, 14, "#c4c7d8"); R(15, -48, 8, 5, "#f2c14e"); }
  return r.join("");
}

// ---- 雲と船（ゆっくり動く） ----
const cloud = (x, y) => `<g class="wcloud" style="animation-delay:-${(x * 7) % 40}s"><rect x="${x}" y="${y}" width="36" height="6" fill="#fff" opacity=".85"/><rect x="${x + 6}" y="${y - 6}" width="20" height="6" fill="#fff" opacity=".85"/><rect x="${x - 6}" y="${y + 6}" width="48" height="4" fill="#dfe8f6" opacity=".85"/></g>`;
const ship = (x, y) => `<g class="wship"><rect x="${x}" y="${y}" width="20" height="5" fill="#8b5a2b"/><rect x="${x + 2}" y="${y + 5}" width="16" height="2" fill="#5a3b22"/><rect x="${x + 9}" y="${y - 16}" width="2" height="16" fill="#5a3b22"/><rect x="${x + 3}" y="${y - 14}" width="6" height="10" fill="#f3efe0"/><rect x="${x + 11}" y="${y - 12}" width="6" height="8" fill="#f3efe0"/></g>`;

let cache = null;
window.WORLD = {
  W, H, T, NODES,
  px: id => { const [x, y] = NODES[id]; return { x: x * T + T / 2, y: y * T + T }; },
  svg(state) { // state: {cleared:{id:true}, gateOpen, castleOpen}
    if (!cache) cache = tiles();
    const L = Object.keys(NODES).map(id => { const p = this.px(id); return landmark(id, p.x, p.y, state.cleared[id], (id === "gate" && !state.gateOpen) || (id === "castle" && !state.castleOpen), state.exempt && state.exempt[id]); }).join("");
    const txt = (x, y, s) => `<text x="${x}" y="${y}" font-family="DotGothic16" font-size="14" fill="#fff8e0" style="paint-order:stroke;stroke:#0c1024;stroke-width:4px">${s}</text>`;
    return `<svg viewBox="0 0 ${W} ${H}" width="100%" shape-rendering="crispEdges" style="display:block" aria-label="ワールドマップ">${cache}${ship(300, 640)}${ship(40, 280)}${L}
      ${txt(10, 975, "第1章　1次の大陸")}${txt(10, 604, "第2章　2次の大陸")}${txt(10, 40, "終章　合格の城")}
      ${cloud(40, 590)}${cloud(250, 300)}${cloud(60, 160)}${cloud(280, 820)}</svg>`;
  }};
const css = document.createElement("style");
css.textContent = `.wcloud{animation:drift 40s linear infinite}@keyframes drift{from{transform:translateX(-60px)}to{transform:translateX(60px)}}
.wship{animation:sail 6s ease-in-out infinite alternate}@keyframes sail{to{transform:translate(-14px,3px)}}`;
document.head.appendChild(css);
}
