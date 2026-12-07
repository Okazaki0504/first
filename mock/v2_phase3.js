// v2.0 フェーズ③（冒険）のモック：ワールドマップ・マップの魔物・相棒シン（4段階）・短い演出・物語・チュートリアル
{
const $ = s => document.querySelector(s);
const M = window.P2.M, S1 = window.P2.S1, S2 = window.P2.S2;
const avg = () => window.P2.avg();

// ---- ドット絵を図形から作る（図形を格子に塗り、外側に輪郭線をつける） ----
function raster(W, H, shapes, outline) {
  const g = Array.from({ length: H }, () => Array(W).fill(null));
  const inPoly = (x, y, p) => { let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { if ((p[i][1] > y) !== (p[j][1] > y) && x < (p[j][0] - p[i][0]) * (y - p[i][1]) / (p[j][1] - p[i][1]) + p[i][0]) c = !c; } return c; };
  for (const s of shapes) { if (s.l) { let [x0, y0, x1, y1] = s.l.map(Math.round); const dx = Math.abs(x1 - x0), dy = -Math.abs(y1 - y0), sx = x0 < x1 ? 1 : -1, sy = y0 < y1 ? 1 : -1; let er = dx + dy;
    for (;;) { if (g[y0] && x0 >= 0 && x0 < W) g[y0][x0] = s.c; if (x0 === x1 && y0 === y1) break; const e2 = 2 * er; if (e2 >= dy) { er += dy; x0 += sx; } if (e2 <= dx) { er += dx; y0 += sy; } } continue; }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const px = x + 0.5, py = y + 0.5;
    const hit = s.e ? ((px - s.e[0]) / s.e[2]) ** 2 + ((py - s.e[1]) / s.e[3]) ** 2 <= 1 : s.p ? inPoly(px, py, s.p) : s.r ? (px >= s.r[0] && px < s.r[0] + s.r[2] && py >= s.r[1] && py < s.r[1] + s.r[3]) : false;
    if (hit) g[y][x] = s.c;
  } }
  if (outline) { const o = g.map(r => r.slice()); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) if (!g[y][x] && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([dx, dy]) => g[y + dy] && g[y + dy][x + dx] && g[y + dy][x + dx] !== "skip")) o[y][x] = outline; return o; }
  return g;
}
window.PIX = { raster: (...a) => raster(...a), toSvg: (...a) => toSvg(...a) };
const toSvg = (g, px, extra = "") => { const H = g.length, W = g[0].length; let r = ""; g.forEach((row, y) => row.forEach((c, x) => { if (c) r += `<rect x="${x}" y="${y}" width="1.02" height="1.02" fill="${c}"/>`; })); return `<svg viewBox="0 0 ${W} ${H}" width="${W * px}" height="${H * px}" shape-rendering="crispEdges" aria-hidden="true" ${extra}>${r}</svg>`; };

// ---- 相棒シン（オレンジの炎のドラゴン）：たまご → 幼竜 → 若竜 → 成竜 ----
const OR = "#ff8a3d", OR2 = "#d9612a", BEL = "#ffd9a8", HORN = "#fff1c9", K = "#141a33", WING = "#e8703a";
const shinStage = () => avg() >= 80 ? 3 : avg() >= 40 ? 2 : avg() >= 1 ? 1 : 0;
const SHIN_NAME = ["たまご", "幼竜", "若竜", "成竜"];
window.shinSvg = function (px = 4, stage = shinStage()) {
  const GW = 64, GH = 46, sh = [];
  if (stage === 0) { sh.push({ e: [32, 28, 12, 15], c: "#fff1d6" }, { e: [28, 32, 8, 9], c: "#f7e2bd" }, { p: [[22, 22], [28, 18], [27, 25]], c: OR }, { p: [[36, 30], [42, 27], [41, 34]], c: OR }, { p: [[27, 38], [33, 36], [31, 41]], c: OR });
    sh.push({ l: [32, 14, 35, 20], c: "#e0c08a" }, { l: [35, 20, 33, 24], c: "#e0c08a" }, { e: [37, 20, 2, 3], c: "#fffaf0" }); }
  else {
    // 横向き（右向き）。原点＝体の真下の地面、yは上向き
    const s = [0, 0.6, 0.82, 1][stage], hb = stage === 1 ? 1.35 : 1.15; // 幼竜は頭を大きめに
    const ox = 35, oy = 44, P = (x, y) => [ox + x * s, oy - y * s];
    const hx = 12, hy = 25; // 頭の付け根（頭の拡大の中心）
    const H = (x, y) => P(hx + (x - hx) * hb, hy + (y - hy) * hb);
    const poly = (pts, c, f = P) => sh.push({ p: pts.map(([x, y]) => f(x, y)), c });
    const ell = (x, y, rx, ry, c, f = P, k = 1) => sh.push({ e: [...f(x, y), rx * s * k, ry * s * k], c });
    const ln = (x1, y1, x2, y2, c, f = P) => { const a = f(x1, y1), b = f(x2, y2); sh.push({ l: [a[0], a[1], b[0], b[1]], c }); };
    const DK = "#7a2a14", WG = "#c9482a", WGF = "#93331c", OR3 = "#b84a20", FL = "#ff5a1a", FY = "#ffcf4a", SP = "#a83a1e";
    const big = stage >= 2;
    // 奥の翼
    const wing = (dx, dy, col) => { const W = big ? [[2, 15], [-2, 30], [-14, 33], [-13, 29], [-18, 26], [-15, 23], [-17, 18], [-13, 17], [-12, 13], [-4, 13]] : [[2, 15], [0, 24], [-8, 25], [-7, 22], [-10, 19], [-6, 17], [-6, 14]];
      poly(W.map(([x, y]) => [x + dx, y + dy]), col); const w = [W[1][0] + dx, W[1][1] + dy];
      ln(W[0][0] + dx, W[0][1] + dy, w[0], w[1], DK); (big ? [2, 4, 6, 8] : [2, 4]).forEach(i => ln(w[0], w[1], W[i][0] + dx, W[i][1] + dy, DK)); sh.push({ r: [...P(w[0] - 0.5, w[1] + 1.5), 1, 1], c: "#fff1c9" }); };
    wing(5, 2, WGF);
    // しっぽ（丸をつないで先を細く）
    [[-7, 6, 4], [-11, 4.5, 3.6], [-15, 3.5, 3.2], [-19, 3.5, 2.8], [-22.5, 5, 2.4], [-25, 7.5, 2], [-26.5, 10.5, 1.6], [-27, 13.5, 1.3]].forEach(([x, y, r]) => ell(x, y, r, r, OR));
    [[-11, 3.2], [-15, 2.2], [-19, 2.2], [-22.5, 3.4]].forEach(([x, y]) => ell(x, y, 2.2, 1.1, OR3));
    if (big) { poly([[-29, 13], [-27, 20], [-26.5, 16], [-24, 18.5], [-25, 13.5], [-27, 12]], FL); poly([[-27.6, 14], [-26.8, 17.5], [-25.6, 14.2]], FY); }
    else ell(-27.2, 15, 1.4, 1.8, FY);
    // 奥の足
    ell(-2, 5, 3.6, 4.6, OR3); sh.push({ r: [...P(-4, 1.6), 5 * s, 1.6 * s], c: OR3 }); ell(10, 5, 2.4, 4, OR3); sh.push({ r: [...P(9, 1.6), 3.6 * s, 1.6 * s], c: OR3 });
    // 体
    ell(0, 10, 9, 7.5, OR); ell(-3, 12.5, 5, 3, "#ffa45e");
    ell(3, 8, 6, 5, BEL);
    [6, 8, 10, 12].forEach(y => { const half = Math.sqrt(Math.max(0, 1 - ((y - 8) / 5) ** 2)) * 5; ln(3 - half + 0.8, y, 3 + half - 0.8, y, "#e9b47a"); });
    // 背中のトゲ
    if (stage >= 1) [[2, 17.2], [-3, 16.8], [-8, 15.2]].concat(big ? [[-12, 12.8]] : []).forEach(([x, y]) => poly([[x - 1.6, y - 1], [x - 1.2, y + 2.6], [x + 1.4, y - 1]], SP));
    // 手前の足（後ろ足・前足）と爪
    ell(-4, 6, 4.2, 5.2, OR); ell(-5.2, 7, 2, 2.6, "#ffa45e"); sh.push({ r: [...P(-7, 1.8), 7 * s, 1.8 * s], c: OR }); [-6.5, -4.5, -2.5].forEach(x => sh.push({ r: [...P(x + 2.6, 0.9), 1, 1], c: "#fff8e8" }));
    ell(7, 7, 2.6, 3.6, OR); sh.push({ r: [...P(6, 3.5), 3 * s, 3 * s], c: OR }); sh.push({ r: [...P(5.6, 1.8), 4.6 * s, 1.8 * s], c: OR }); [8.4, 9.8].forEach(x => sh.push({ r: [...P(x, 0.9), 1, 1], c: "#fff8e8" }));
    // 首（のどは明るい色とうろこ）
    [[6, 15, 4.5], [8, 18.5, 4], [10, 21.5, 3.6], [11.5, 24, 3.4]].forEach(([x, y, r]) => ell(x, y, r, r, OR));
    [[7.8, 14.6, 2.6], [9.6, 18, 2.4], [11.4, 21, 2.2]].forEach(([x, y, r]) => ell(x, y, r * 0.9, r, BEL));
    [[8.6, 13.6], [10, 16.6], [11.4, 19.6]].forEach(([x, y]) => ln(x - 1.6, y, x + 1.2, y + 0.8, "#e9b47a"));
    if (stage >= 1) [[9.5, 25.8], [7.6, 22.6], [5.6, 19.2]].forEach(([x, y]) => poly([[x - 1.4, y - 0.6], [x - 1.6, y + 2.4], [x + 1, y]], SP)); // 首のトゲ
    // 手前の翼
    wing(0, 0, WG);
    // 頭
    poly([[10.5, 27.4], [6.5, 29.2], [10, 25.2]], OR3, H); // ほおのひれ
    const HN = stage === 3 ? "#f2c14e" : HORN, HN2 = stage === 3 ? "#c99a2a" : "#d9c79a";
    if (stage === 1) { poly([[11.6, 30.2], [8.6, 33.6], [9.4, 30.4], [10.4, 29]], HN, H); }
    else { poly([[12.6, 30.6], [7.4, 36.4], [9.4, 32], [11, 29.8]], HN2, H); poly([[11.6, 30.2], [5, 35], [7, 31.5], [10, 29]], HN, H); }
    ell(13, 27, 5, 4.2, OR, H, hb); ell(11.6, 28.6, 2.4, 1.6, "#ffb070", H, hb);
    poly([[15, 29], [22.5, 27.6], [23.5, 25.6], [22.5, 24], [15, 24]], OR, H); // 口先
    poly([[15, 24.6], [21.5, 23.9], [20, 22.4], [15, 22.6]], OR3, H); // 下あご
    ln(16, 24.3, 22.3, 24.1, K, H); sh.push({ r: [...H(20.2, 24.8), 1, 1], c: "#fff" }); if (big) sh.push({ r: [...H(17.6, 24.8), 1, 1], c: "#fff" });
    sh.push({ r: [...H(21.6, 27.2), 1, 1], c: K }); // 鼻の穴
    if (big) { const e = H(15, 28.4); sh.push({ r: [e[0], e[1], 2.6, 1.8], c: "#ffe066" }, { r: [e[0] + 1.2, e[1], 1, 1.8], c: K }); ln(13, 30, 17.8, 29.2, K, H); } // するどい目と眉
    else { const e = H(14.8, 28.6); sh.push({ r: [e[0], e[1], 2.4, 2.6], c: K }, { r: [e[0], e[1], 1, 1], c: "#fff" }); }
    if (stage === 3) { ell(4, 11, 1.4, 1.4, "#5ec8f2", P, 1 / s); sh.push({ r: [...P(3.2, 11.8), 0.9, 0.9], c: "#fff" }); poly([[23.5, 26], [27, 27.6], [26, 25.4], [28.6, 24.8], [25.6, 24], [23.4, 24.6]], FL, H); } // 胸の宝石・口の火
  }
  return toSvg(raster(GW, GH, sh, K), px * 0.42, `aria-label="シン（${SHIN_NAME[stage]}）"`);
};

// ---- 演出（2〜3秒・タップで飛ばせる） ----
function movie(html, ms, done) {
  const o = document.createElement("div"); o.className = "movie"; o.innerHTML = html + `<div class="skip">タップでスキップ</div>`;
  document.body.appendChild(o);
  const end = () => { if (!o.isConnected) return; o.remove(); done && done(); };
  o.onclick = end; setTimeout(end, ms);
}
const mon = (c, px, k) => window.P2.mon(c, px, k);
window.introMovie = (name, color, done) => movie(`<div class="mv-bg"></div><div class="mv-mon">${mon(color, 10)}</div><div class="mv-box"><span class="pix">${name}</span> があらわれた！</div>`, 2400, done);
window.winMovie = (name, done) => movie(`<div class="mv-bg win"></div><div class="mv-hero">${window.P2.hero(5)}</div><div class="mv-shin">${shinSvg(8)}</div><div class="mv-box"><span class="pix">${name}</span> をたおした！<br><span style="color:var(--gold)">EXP +40 ・ GOLD +40</span></div>`, 2600, done);
function talk(lines, done) { // 会話（タップで次へ）
  let i = 0; const o = document.createElement("div"); o.className = "movie talk";
  const face = who => who === "シン" ? shinSvg(10) : who === "あなた" ? window.P2.hero(5) : who.startsWith("B:") ? window.bossSvg(who.slice(2), 5) : residentSvg(8, who);
  const name = who => who.startsWith("B:") ? BOSS[who.slice(2)].n : who;
  const draw = () => { const [who, text] = lines[i]; o.innerHTML = `<div class="mv-bg ${who.startsWith("B:") ? "boss" : ""}"></div><div class="mv-face">${face(who)}</div><div class="mv-box"><div class="pix" style="color:${who.startsWith("B:") ? "var(--hp)" : "var(--mp)"};font-size:13px">${name(who)}</div>${text}<div class="next">▼ タップで次へ（${i + 1}/${lines.length}）</div></div>`; };
  draw(); document.body.appendChild(o);
  o.onclick = () => { i++; if (i >= lines.length) { o.remove(); done && done(); } else draw(); };
}
// 街の人（ドット絵）
const PEOPLE = { "長老": ["#c4c7d8", "#6b6fae"], "子ども": ["#5a3b22", "#ff9f6b"], "商人": ["#2a1a10", "#7ee08a"], "大工": ["#8b5a2b", "#5ec8f2"], "町長": ["#f3efe0", "#b48cff"], "パン屋": ["#d9612a", "#f3efe0"] };
function residentSvg(px, who) { const [hair, cloth] = PEOPLE[who] || PEOPLE["商人"];
  return toSvg(raster(16, 20, [{ e: [8, 6, 4, 4.2], c: "#f5d6b4" }, { e: [8, 3.5, 4.4, 2.6], c: hair }, { r: [4, 10, 8, 7], c: cloth }, { r: [5, 17, 2, 2], c: "#3a2a1a" }, { r: [9, 17, 2, 2], c: "#3a2a1a" }, { r: [6, 6, 1, 1.5], c: K }, { r: [9, 6, 1, 1.5], c: K }, { r: [7, 8.4, 2, 0.8], c: "#c96a5a" }], K), px); }

// ボス：名前・口ぐせ・戦う前と倒した後の会話（3〜4行）
const BOSS = {
  fin: { n: "簿記ゴーレム王", c: "#c9a26b", k: "slime", pre: [["シン", "鉱山の奥から、地ひびきが……！"], ["B:fin", "借方……貸方……。帳尻ノ合ワヌ者ハ、ココヲ通サヌ……"], ["シン", "数字はうそをつかない。きみの計算を信じて！"]],
    post: [["B:fin", "バ、バランスシートガ……一致シタ……。見事……"], ["シン", "やったー！ 鉱山に光がもどったよ！"], ["シン", "剣が金色にかがやいてる……！ 次へ行こう！"]] },
  eco: { n: "需給の双頭竜", c: "#5ec8f2", k: "bat", pre: [["シン", "川の上流で、ふたつの声がケンカしてる……？"], ["B:eco", "「高く売りたい！」「安く買いたい！」……ならば勝負で決めようぞ！"], ["シン", "答えは、ふたつの線が交わるところ。グラフを思い出して！"]],
    post: [["B:eco", "均衡……か。我らの負けだ、旅の者よ。"], ["シン", "平原に風がもどった！ 盾も強くなったね！"]] },
  mgt: { n: "迷いの軍師", c: "#b48cff", k: "ghost", pre: [["B:mgt", "ふふ……。強みも弱みも知らぬ者に、勝利はない。"], ["シン", "外の機会と脅威も、ちゃんと見てきたもんね！"], ["シン", "修行の成果を見せてやろう！"]],
    post: [["B:mgt", "……その戦略、見事。わたしの迷いも晴れたようだ。"], ["シン", "城下町に人がもどってきたよ！"]] },
  ops: { n: "歯車の大巨人", c: "#8f949e", k: "slime", pre: [["B:ops", "ムダ・ムラ・ムリ……排除……排除スル……"], ["シン", "工程のことなら、ぼくたちも負けないよ！"], ["シン", "ボトルネックを見つければ勝てるよ！"]],
    post: [["B:ops", "カイゼン……カンリョウ……"], ["シン", "谷の工房が、また動き出した！"]] },
  law: { n: "条文の番人", c: "#e6eef8", k: "ghost", pre: [["B:law", "第一条！ 根拠なき者の通行を禁ず！"], ["シン", "根拠なら、ちゃんと頭に入ってるよ！"], ["B:law", "ならば示してみよ！"]],
    post: [["B:law", "……異議なし。通ってよろしい。"], ["シン", "神殿の鐘が鳴ってる！ 兜もピカピカだ！"]] },
  it: { n: "電脳の大蜘蛛", c: "#7ee08a", k: "bat", pre: [["B:it", "ゼロとイチの糸で、からめとってあげる……"], ["シン", "仕組みがわかれば、糸なんてこわくない！"], ["B:it", "ふふ……やってごらん？"]],
    post: [["B:it", "エラー……エラー……再起動……シマス……"], ["シン", "洞窟の水晶が光ってる！ 魔法の書も強くなった！"]] },
  sme: { n: "霧の海賊船長", c: "#ff6b6b", k: "slime", pre: [["B:sme", "ガハハ！ 白書の数字、ぜんぶ覚えてるってのかい？"], ["シン", "白書の地図なら、ちゃんと読んできたよ！"], ["B:sme", "おもしれえ、かかってきな！"]],
    post: [["B:sme", "まいった！ 港はお前さんたちに返すぜ。"], ["シン", "港の霧が晴れた！ マントが風になびいてる！"]] },
  c1: { n: "組織の塔の主", c: "#6b6fae", k: "ghost", pre: [["B:c1", "人を動かすのは仕組みか、想いか……。答えてみよ。"], ["シン", "社長さんの想いと、組織の仕組み。両方だよね！"], ["シン", "答えは与件文の中にあるよ！"]],
    post: [["B:c1", "……よかろう。この会社の未来、そなたに託す。"], ["長老", "おお、役所に灯りがともったぞ！"], ["シン", "街がひとまわり大きくなったね！"]] },
  c2: { n: "市場の塔の主", c: "#b5523b", k: "bat", pre: [["B:c2", "客の心をつかめぬ者は、ここで終わりよ。"], ["シン", "だれに、何を、どうやって。だよね！"]], post: [["B:c2", "……その提案、買った！"], ["商人", "市場ににぎわいがもどってきたよ！"]] },
  c3: { n: "工程の塔の主", c: "#8f949e", k: "slime", pre: [["B:c3", "納期は待ってくれんぞ！"], ["シン", "生産計画と現場の改善、両方でいこう！"]], post: [["B:c3", "……ふむ、この工場はもう大丈夫だ。"], ["大工", "工房の槌の音、聞こえるかい？"]] },
  c4: { n: "財宝の塔の主", c: "#c9a26b", k: "ghost", pre: [["B:c4", "その計算、1円でも狂えば命取りじゃ。"], ["シン", "電卓の準備はいい？ 落ち着いていこう！"]], post: [["B:c4", "見事な計算じゃ……。宝はそなたのものよ。"], ["町長", "銀行が建つぞ！ 街の未来は明るい！"]] }};

// 章の物語（5〜8行・明るい冒険＋少し熱い）
const STORY = {
  prologue: [["シン", "……あ、目がさめた？ はじめまして！ ぼくはシン。見習いのドラゴンだよ。"], ["シン", "ここは中小企業の国。たくさんの会社と、がんばる人たちが暮らしているんだ。"], ["シン", "でもいま、国じゅうが「経営の悩み」の霧につつまれてる……。"], ["シン", "霧を晴らせるのは、知識の力を持つ「中小企業診断士」だけなんだって。"], ["シン", "……え、きみが目指してくれるの！？"], ["シン", "そうこなくっちゃ！ いっしょに合格の城まで行こう！"]],
  ch1: [["シン", "見て！ ここが1次の大陸。7つのダンジョンに、それぞれボスがいるよ。"], ["シン", "どこから行ってもいいんだ。得意な場所から攻めるのも作戦だよ。"], ["シン", "7体のボスをぜんぶ倒すと、北の「1次試験の門」がひらく。"], ["シン", "1日1問でも、前に進めばだいじょうぶ。"], ["シン", "そのとおり！ ぼくも、きみといっしょに大きくなるからね！"]],
  ch2: [["シン", "門をこえた……！ ここが2次の大陸だよ。"], ["シン", "4つの塔には、本当に困っている会社の話が眠ってる。"], ["シン", "知識を組み合わせて、会社を助ける力がためされるんだ。"], ["長老", "旅の方！ どうか塔の霧を晴らしてくだされ。街のみなが待っておる。"], ["シン", "まかせて！ ぼくたちが、かならず助けるよ！"], ["シン", "塔を攻略するたびに、きみの街も大きくなるよ。いこう！"]],
  fin: [["シン", "ついに来たね……合格の城。"], ["シン", "ここでは、これまでのぜんぶの科目から問題が出る。"], ["シン", "でも大丈夫。きみが毎日つみ重ねてきたこと、ぼくはぜんぶ見てたよ。"], ["町長", "街のみんなも、外で応援しておりますぞ！"], ["シン", "さあ、最後までいっしょに行こう！"], ["シン", "うん！ 合格の城の門、ひらけーっ！"]]};
// 街の人の声（街の発展に合わせて変わる・頼みごと）
const TOWN_TALK = [
  [["長老", "まだテントばかりで、夜は冷えるのう……。"], ["長老", "事例の塔を攻略してくれたら、家が建てられるんじゃが。"]],
  [["子ども", "小屋ができたよ！ ありがとう！"], ["子ども", "次は市場がほしいなあ。市場の塔、たのんだよ！"]],
  [["商人", "木の家が建って、旅の商人も来るようになりましたわ。"], ["商人", "工房の塔が静かになれば、道具も仕入れられるんですが……。"]],
  [["大工", "石の館だ！ こんな立派な仕事、腕が鳴ったぜ。"], ["大工", "財宝の塔のお宝で、もっとでかい建物を建てようや！"]],
  [["パン屋", "城館ですって！ 近くの村からも人が引っ越してきたのよ。"], ["パン屋", "焼きたてのパン、冒険のおともにどうぞ！"]],
  [["町長", "黄金の殿堂……！ この街は国いちばんになりました。"], ["町長", "あなたこそ、この国の診断士ですな！"]]];
window.bossSequence = id => { const b = BOSS[id]; movie(`<div class="mv-bg boss"></div><div class="warn">⚠ WARNING ⚠</div>`, 1800, () => talk(b.pre, () => movie(`<div class="mv-bg boss"></div><div class="mv-mon">${window.bossSvg(id, 6)}</div><div class="mv-box"><span class="pix" style="color:var(--hp)">${b.n}</span> があらわれた！<br><span class="muted">10問中8問正解で勝利（モック：バトルは省略）</span></div>`, 2600, () => movie(`<div class="mv-bg win"></div><div class="victory">VICTORY!</div>`, 2000, () => talk(b.post))))); };

// ---- ワールドマップ ----
const PLACE = { fin: "黄金の鉱山", eco: "平原の風車村", mgt: "城下町", ops: "工房の谷", law: "白亜の神殿", it: "水晶の洞窟", sme: "霧の港町", c1: "組織の塔", c2: "市場の塔", c3: "工程の塔", c4: "財宝の塔" };
window.vWorld = function () {
  const all = [...S1, ...S2], done1 = S1.every(s => M[s.id] >= 100 || EX.has(s.id)), done2 = S2.every(s => M[s.id] >= 100), Wd = window.WORLD;
  const cleared = {}, exempt = {}; all.forEach(s => { cleared[s.id] = M[s.id] >= 100; exempt[s.id] = EX.has(s.id); });
  const at = id => { const p = Wd.px(id); return `left:${p.x / Wd.W * 100}%;top:${p.y / Wd.H * 100}%`; };
  const nodes = all.map(s => `<button class="wnode" data-subj="${s.id}" style="${at(s.id)}" aria-label="${PLACE[s.id]}（${s.n}）"><span class="whit"></span><span class="wl ${EX.has(s.id) ? "exl" : ""}">${PLACE[s.id]}<b>${s.n.replace("・経済政策", "").replace("経営・政策", "")} ${EX.has(s.id) ? "免除" : M[s.id] + "%"}</b></span></button>`).join("");
  const hp = Wd.px("start");
  return `
 <section class="win" style="margin-bottom:12px"><div class="row" style="justify-content:space-between"><span class="pix" style="font-size:15px">合格の城まで</span><span class="pix" style="color:var(--gold);font-size:20px">1次まで244日</span></div>
  <div class="muted">全科目の習熟 ${avg()}%${EX.size ? `（免除${EX.size}科目をのぞく）` : ""}　・　好きな場所から挑戦できます</div></section>
 <div class="world">${Wd.svg({ cleared, exempt, gateOpen: done1, castleOpen: done2 })}${nodes}
  <button class="wnode gate" style="${at("gate")}"><span class="whit"></span><span class="wl">1次試験の門<b>${done1 ? "挑戦できる" : EX.size ? `🔒 残り${7 - EX.size}体のボスで解放` : "🔒 7体のボスで解放"}</b></span></button>
  <button class="wnode castle" style="${at("castle")}"><span class="whit" style="width:96px;height:96px"></span><span class="wl">合格の城（ラスボス）<b>${done2 ? "挑戦できる" : "🔒 全ボスで解放"}</b></span></button>
  <div class="wshin" style="left:${(hp.x + 30) / Wd.W * 100}%;top:${(hp.y - 4) / Wd.H * 100}%">${window.P2.hero(0.9)}${shinSvg(1.3)}</div></div>
 <section class="win" style="margin-top:12px"><h2 style="margin-top:0">モックで見る</h2>
  <div class="muted">物語（章のはじまりで1回だけ流れます）</div>
  <div class="chips" style="margin:6px 0 10px">${[["prologue", "序章"], ["ch1", "第1章"], ["ch2", "第2章"], ["fin", "終章"]].map(([k, l]) => `<button class="chip" data-story="${k}">${l}</button>`).join("")}</div>
  <div class="muted">ボス戦の演出（戦う前と倒した後に会話）</div>
  <div class="bossgrid">${Object.keys(BOSS).map(k => `<button data-boss="${k}">${window.bossSvg ? window.bossSvg(k, 1.5) : ""}<span>${BOSS[k].n}</span></button>`).join("")}</div></section>`;
};

// ---- 1次試験の科目免除 ----
const EX = window.P2.EX;
function exemptPicker(done, fromSettings) {
  const sel = new Set(EX), before = new Set(EX), o = document.createElement("div"); o.className = "movie talk expick";
  const draw = () => { const all1 = S1.every(s => sel.has(s.id)), back = [...before].filter(k => !sel.has(k));
    o.innerHTML = `<div class="mv-bg"></div><div class="exbox2 win"><div class="row" style="gap:10px">${shinSvg(5)}<div><div class="pix" style="color:var(--mp)">シン</div>${fromSettings ? "免除の科目を変えるんだね。" : "ところで、1次試験で免除されている科目はある？"}<div class="muted">免除した科目は「達成済み」になって、単語帳や出題から外れるよ。あとから設定で変えられるからね。</div></div></div>
     <button class="exopt ${sel.size === 0 ? "on" : ""}" data-ex="none">免除はない</button>
     <div class="exgrid">${S1.map(s => `<button class="exopt ${sel.has(s.id) ? "on" : ""}" data-ex="${s.id}">${s.n}</button>`).join("")}</div>
     <button class="exopt ${all1 ? "on" : ""}" data-ex="all">1次は合格済み（2次だけ受ける）</button>
     ${back.length ? `<div class="exwarn">免除をやめる科目：${back.map(k => S1.find(s => s.id === k).n).join("・")}<br>これまでの解答の記録から、習熟度を計算し直します（記録がなければ0%から）。</div>` : ""}
     <button class="btn" id="exOk" style="margin-top:10px">${fromSettings ? "この内容で変更する" : "これで決定"}</button></div>`;
    o.querySelectorAll("[data-ex]").forEach(b => b.onclick = e => { e.stopPropagation(); const k = b.dataset.ex;
      if (k === "none") sel.clear(); else if (k === "all") { if (S1.every(s => sel.has(s.id))) sel.clear(); else S1.forEach(s => sel.add(s.id)); } else sel.has(k) ? sel.delete(k) : sel.add(k); draw(); });
    o.querySelector("#exOk").onclick = e => { e.stopPropagation(); EX.clear(); sel.forEach(k => EX.add(k)); o.remove(); window.rerender(); done && done(); }; };
  draw(); document.body.appendChild(o);
}
window.exemptPicker = exemptPicker;
window.vSettingsP5 = () => vSettings().replace('<div class="set">', `<div class="set"><span>1次試験の免除科目</span><button class="btn ghost sm" id="exBtn" style="width:auto">${EX.size === 0 ? "なし" : S1.every(s => EX.has(s.id)) ? "1次は合格済み" : [...EX].map(k => S1.find(s => s.id === k).slot).join("・") + "（" + EX.size + "科目）"} ＞</button></div><div class="set">`);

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
  box.innerHTML = `${shinSvg(6)}<div><div class="pix" style="color:var(--mp)">シン</div>${text}<div class="row" style="gap:8px;margin-top:6px">${el ? "" : `<button class="btn sm" id="tutNext">${tut === TUT.length - 1 ? "はじめる" : "つぎへ"}</button>`}<button class="btn ghost sm" id="tutSkip">スキップ</button></div></div>`;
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
window.vHomeP2 = function () { return `<section class="win"><div class="row" style="gap:12px"><div style="flex:none">${shinSvg(8)}</div><div><div class="pix" style="color:var(--mp)">シン（${SHIN_NAME[shinStage()]}）</div><div style="font-size:13px">今日も1問からいこう！ 連続23日、すごいよ！</div><button class="btn sm" id="tutStart" style="margin-top:6px">チュートリアルを試す（モック）</button></div></div><div class="muted" style="margin-top:6px">シンは全科目の習熟度で育ちます：たまご→幼竜（1%〜）→若竜（40%〜）→成竜（80%〜）</div><div class="row" style="justify-content:space-around;margin-top:6px">${[0, 1, 2, 3].map(s => `<div style="text-align:center">${shinSvg(3, s)}<div class="muted">${SHIN_NAME[s]}</div></div>`).join("")}</div></section>` + homeP2().replace(/(<svg viewBox="0 0 120 60"[\s\S]*?<\/svg>)/, `$1<button class="btn ghost sm" id="townTalk" style="margin-top:8px">街の人と話す（街の発展で会話が変わる）</button>`); };
const prevBind = window.bindExtra;
window.bindExtra = function () {
  prevBind && prevBind();
  const eb = $("#exBtn"); if (eb) eb.onclick = () => exemptPicker(null, true);
  document.querySelectorAll(".wnode[data-subj]").forEach(b => b.onclick = () => { if (EX.has(b.dataset.subj)) { talk([["シン", `${S1.find(s => s.id === b.dataset.subj).n}は免除科目だよ。ここはもう達成済み！（設定で変えられるよ）`]]); return; } window.P2.setSubj(b.dataset.subj); worldMode = false; window.rerender(); scrollTo(0, 0); });
  const tw = $("#toWorld"); if (tw) tw.onclick = () => { worldMode = true; window.rerender(); };
  document.querySelectorAll("[data-story]").forEach(b => b.onclick = () => talk(STORY[b.dataset.story]));
  document.querySelectorAll("[data-boss]").forEach(b => b.onclick = () => window.bossSequence(b.dataset.boss));
  const tt = $("#townTalk"); if (tt) tt.onclick = () => { const t = Math.min(5, Math.floor(S2.reduce((a, s) => a + M[s.id], 0) / S2.length / 20)); talk(TOWN_TALK[t]); };
  const ts = $("#tutStart"); if (ts) ts.onclick = () => window.startTutorial();
  // バトル開始・撃破の演出
  document.querySelectorAll("[data-go=battle]").forEach(b => { const orig = b.onclick; b.onclick = () => window.introMovie("簿記ゴーレム", "#c9a26b", () => { orig && orig(); if (tut >= 0) tutDraw(); }); });
  document.querySelectorAll("[data-go=next]").forEach(b => { const orig = b.onclick; const ok = document.querySelector(".choice.right") && !document.querySelector(".choice.wrong"); b.onclick = () => ok ? window.winMovie("簿記ゴーレム", orig) : orig && orig(); });
  if (tut >= 0) setTimeout(tutDraw, 50);
};
window.rerender();
// 初回は序章の物語（モックでは毎回）
setTimeout(() => talk(STORY.prologue, () => exemptPicker()), 400);

const css = document.createElement("style");
css.textContent = `
.world{position:relative;border:3px solid var(--line);border-radius:6px;overflow:hidden}
.wnode{position:absolute;transform:translate(-50%,calc(-100% + 22px));background:none;border:0;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:2px;color:var(--ink);padding:0}
.exl{border-color:#eaf6ff!important;box-shadow:0 0 8px #eaf6ff88}.exl b{color:#eaf6ff!important}
.expick{place-items:center;overflow:auto}.exbox2{position:relative;max-width:420px;margin:16px;font-size:14px}
.exopt{display:block;width:100%;margin-top:8px;padding:9px;border-radius:6px;border:2px solid var(--line);background:var(--panel2);color:var(--ink);font-weight:700;cursor:pointer}.exopt.on{border-color:#eaf6ff;background:#3a4a6a;box-shadow:0 0 8px #eaf6ff66}
.exgrid{display:grid;grid-template-columns:1fr 1fr;gap:0 6px}.exwarn{margin-top:10px;font-size:12px;color:#ffd9a8;background:#3a2a1a;border-radius:6px;padding:8px}
.whit{display:block;width:56px;height:56px}
.bossgrid{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-top:6px}.bossgrid button{background:var(--panel2);border:2px solid var(--line);border-radius:6px;color:var(--ink);padding:4px 2px;cursor:pointer;display:flex;flex-direction:column;align-items:center;font-size:11px}
.wic{display:grid;place-items:center;width:40px;height:40px;border-radius:50%;background:#2a3466;border:3px solid var(--line);font-size:20px;box-shadow:0 3px 0 #0c1024}
.wic.tower{border-radius:6px;background:#4a2a3a}
.wnode.clear .wic{background:var(--gold);color:var(--night)}
.wl{font-size:11px;font-weight:700;text-align:center;line-height:1.25;white-space:nowrap;background:#0c1024d9;border:2px solid var(--line);border-radius:4px;padding:1px 5px}
.wl b{display:block;font:11px var(--px);color:var(--gold)}
.wnode.gate .wic,.wnode.castle .wic{width:52px;height:52px;font-size:26px;background:#3a1a24;border-color:var(--hp)}
.wnode.locked{opacity:.75}
.wshin{position:absolute;display:flex;align-items:flex-end;transform:translate(-50%,-100%);animation:bob 1.6s ease-in-out infinite}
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
