// v2.0 フェーズ③（冒険）のモック：ワールドマップ・マップの魔物・相棒シン（4段階）・短い演出・物語・チュートリアル
{
const $ = s => document.querySelector(s);
const M = window.P2.M, S1 = window.P2.S1, S2 = window.P2.S2;
const avg = () => { const v = Object.values(M); return Math.round(v.reduce((a, b) => a + b, 0) / v.length); };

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
const toSvg = (g, px, extra = "") => { const H = g.length, W = g[0].length; let r = ""; g.forEach((row, y) => row.forEach((c, x) => { if (c) r += `<rect x="${x}" y="${y}" width="1.02" height="1.02" fill="${c}"/>`; })); return `<svg viewBox="0 0 ${W} ${H}" width="${W * px}" height="${H * px}" shape-rendering="crispEdges" aria-hidden="true" ${extra}>${r}</svg>`; };

// ---- 相棒シン（オレンジの炎のドラゴン）：たまご → 幼竜 → 若竜 → 成竜 ----
const OR = "#ff8a3d", OR2 = "#d9612a", BEL = "#ffd9a8", HORN = "#fff1c9", K = "#141a33", WING = "#e8703a";
const shinStage = () => avg() >= 80 ? 3 : avg() >= 40 ? 2 : avg() >= 1 ? 1 : 0;
const SHIN_NAME = ["たまご", "幼竜", "若竜", "成竜"];
window.shinSvg = function (px = 4, stage = shinStage()) {
  const G = 40, sh = [];
  if (stage === 0) sh.push({ e: [20, 27, 9, 11], c: "#fff1d6" }, { e: [17, 30, 6, 6], c: "#f7e2bd" }, { p: [[13, 20], [17, 17], [16, 22]], c: OR }, { p: [[23, 26], [27, 24], [26, 29]], c: OR }, { p: [[17, 33], [21, 32], [19, 35]], c: OR }, { l: [20, 16, 22, 20], c: "#e0c08a" }, { l: [22, 20, 21, 23], c: "#e0c08a" });
  else {
    const s = [0, 0.72, 0.92, 1.12][stage], cx = 20, base = 39, P = (x, y) => [cx + x * s, base - y * s], M = pts => pts.map(([x, y]) => P(x, y)), MR = pts => pts.map(([x, y]) => P(-x, y));
    const DK = "#7a2a14", WG = stage === 3 ? "#d8452a" : "#c9482a", FL = "#ff5a1a", FY = "#ffcf4a";
    if (stage === 3) [-1, 1].forEach(d => sh.push({ p: M([[9 * d, 3], [12 * d, 9], [11 * d, 5.5], [14 * d, 7], [12.5 * d, 2]]), c: FL }, { p: M([[10.5 * d, 3], [11.6 * d, 6.5], [12.5 * d, 3]]), c: FY })); // 足もとの炎
    const wing = [[-3, 14], [-10, 25], [-17, 28], [-15, 22], [-18, 18], [-14, 16], [-16, 11], [-10, 12], [-6, 9]];
    const wing1 = [[-3, 13], [-9, 20], [-13, 20], [-11, 15], [-12, 11], [-6, 10]];
    [M, MR].forEach(f => { const w = stage === 1 ? wing1 : wing; sh.push({ p: f(w), c: WG });
      const j = f([w[1]])[0], t = f([w[2]])[0], b0 = f([w[0]])[0]; sh.push({ l: [b0[0], b0[1], j[0], j[1]], c: DK }, { l: [j[0], j[1], t[0], t[1]], c: DK });
      if (stage > 1) [w[4], w[6], w[8]].forEach(q => { const z = f([q])[0]; sh.push({ l: [j[0], j[1], z[0], z[1]], c: DK }); }); });
    sh.push({ p: M([[3, 5], [12, 2], [16, 6], [15, 8], [11, 5], [5, 8]]), c: OR2 }); // しっぽ
    if (stage >= 2) sh.push({ p: M([[14, 8], [16.5, 15], [16.5, 10], [19.5, 12], [18.5, 6.5], [15.5, 5]]), c: FL }, { p: M([[15.3, 8], [16.6, 12], [17.8, 8], [16.4, 6.5]]), c: FY });
    else sh.push({ e: [...P(16.3, 7.5), 1.3, 1.6], c: FY });
    [-1, 1].forEach(d => { sh.push({ e: [...P(4.6 * d, 4), 3 * s, 3.6 * s], c: OR }, { r: [...P(4.6 * d - 2.6, 1.6), 5.2 * s, 1.6 * s], c: OR2 }); // 足
      [-1.8, 0, 1.8].forEach(o => sh.push({ r: [...P(4.6 * d + o - 0.4, 0.4), 1, 1], c: "#fff8e8" })); });
    sh.push({ e: [...P(0, 8), 6 * s, 7 * s], c: OR }); // 体
    sh.push({ e: [...P(3.6, 7.5), 2.4 * s, 5.4 * s], c: OR2 }); // 体の影
    sh.push({ e: [...P(0, 7.5), 3.6 * s, 5.6 * s], c: BEL }); // おなか
    [4.5, 7, 9.5, 12].forEach(y => { const a = P(-2.8, y), b = P(2.8, y); sh.push({ l: [a[0], a[1], b[0], b[1]], c: "#e9b47a" }); });
    [-1, 1].forEach(d => { sh.push({ e: [...P(6 * d, 9.5), 1.8 * s, 2.8 * s], c: OR2 }); sh.push({ r: [...P(6 * d - 0.6, 7), 1, 1], c: "#fff8e8" }); }); // 腕と爪
    sh.push({ e: [...P(0, 17), 5.6 * s, 4.8 * s], c: OR }); // 頭
    sh.push({ e: [...P(-2, 19), 2.4 * s, 1.6 * s], c: "#ffb070" }); // 頭のつや
    sh.push({ e: [...P(0, 14.3), 3.7 * s, 2.4 * s], c: "#ffa45e" }); // 鼻先
    sh.push({ r: [...P(-1.6, 15), 1, 1], c: K }, { r: [...P(1.2, 15), 1, 1], c: K }); // 鼻の穴
    [M, MR].forEach(f => { sh.push({ p: f([[-5, 17], [-8.8, 18.6], [-5.6, 15]]), c: OR2 }); }); // ほおのひれ
    const HN = stage === 3 ? "#f2c14e" : HORN;
    [M, MR].forEach(f => sh.push({ p: f(stage === 1 ? [[-3, 20], [-5.5, 23.5], [-4.8, 19.5]] : [[-3.4, 20], [-9, 26], [-6.6, 21.4], [-5, 18.6]]), c: HN })); // 角（後ろへ反る）
    if (stage >= 2) [[-1.3, 21.2], [0, 24.2], [1.3, 21.2]].length && sh.push({ p: M([[-1.3, 21.4], [0, 24.2], [1.3, 21.4]]), c: OR2 }); // とさか
    if (stage === 1) [-1, 1].forEach(d => { sh.push({ r: [...P(2.8 * d - 1, 18.6), 2, 2.4], c: K }, { r: [...P(2.8 * d - 1, 18.6), 1, 1], c: "#fff" }); }); // 丸い目
    else [-1, 1].forEach(d => { const e = P(2.9 * d - 1.1, 18.4); sh.push({ r: [e[0], e[1], 2.4, 1.6], c: "#ffe066" }, { r: [e[0] + (d < 0 ? 1.4 : 0.2), e[1], 0.9, 1.6], c: K });
      const a = P(4.8 * d, 19.6), b = P(1.4 * d, 18.9); sh.push({ l: [a[0], a[1], b[0], b[1]], c: K }); }); // するどい目と眉
    if (stage === 3) sh.push({ e: [...P(0, 11), 1.4, 1.4], c: "#5ec8f2" }, { r: [...P(-0.5, 11.8), 0.8, 0.8], c: "#fff" }); // 胸の宝石
  }
  return toSvg(raster(G, G, sh, K), px * 0.64, `aria-label="シン（${SHIN_NAME[stage]}）"`);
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
  const face = who => who === "シン" ? shinSvg(10) : who === "あなた" ? window.P2.hero(5) : who.startsWith("B:") ? mon(BOSS[who.slice(2)].c, 11, BOSS[who.slice(2)].k) : residentSvg(8, who);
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
  mgt: { n: "迷いの軍師", c: "#b48cff", k: "ghost", pre: [["B:mgt", "ふふ……。強みも弱みも知らぬ者に、勝利はない。"], ["あなた", "外の機会と脅威も、ちゃんと見てきた。"], ["シン", "修行の成果を見せてやろう！"]],
    post: [["B:mgt", "……その戦略、見事。わたしの迷いも晴れたようだ。"], ["シン", "城下町に人がもどってきたよ！"]] },
  ops: { n: "歯車の大巨人", c: "#8f949e", k: "slime", pre: [["B:ops", "ムダ・ムラ・ムリ……排除……排除スル……"], ["シン", "工程のことなら、ぼくたちも負けないよ！"], ["あなた", "ボトルネックを見つければいい。"]],
    post: [["B:ops", "カイゼン……カンリョウ……"], ["シン", "谷の工房が、また動き出した！"]] },
  law: { n: "条文の番人", c: "#e6eef8", k: "ghost", pre: [["B:law", "第一条！ 根拠なき者の通行を禁ず！"], ["シン", "根拠なら、ちゃんと頭に入ってるよ！"], ["あなた", "いくぞ、シン！"]],
    post: [["B:law", "……異議なし。通ってよろしい。"], ["シン", "神殿の鐘が鳴ってる！ 兜もピカピカだ！"]] },
  it: { n: "電脳の大蜘蛛", c: "#7ee08a", k: "bat", pre: [["B:it", "ゼロとイチの糸で、からめとってあげる……"], ["シン", "仕組みがわかれば、糸なんてこわくない！"], ["あなた", "魔法の書、ひらけ！"]],
    post: [["B:it", "エラー……エラー……再起動……シマス……"], ["シン", "洞窟の水晶が光ってる！ 魔法の書も強くなった！"]] },
  sme: { n: "霧の海賊船長", c: "#ff6b6b", k: "slime", pre: [["B:sme", "ガハハ！ 白書の数字、ぜんぶ覚えてるってのかい？"], ["シン", "白書の地図なら、ちゃんと読んできたよ！"], ["B:sme", "おもしれえ、かかってきな！"]],
    post: [["B:sme", "まいった！ 港はお前さんたちに返すぜ。"], ["シン", "港の霧が晴れた！ マントが風になびいてる！"]] },
  c1: { n: "組織の塔の主", c: "#6b6fae", k: "ghost", pre: [["B:c1", "人を動かすのは仕組みか、想いか……。答えてみよ。"], ["シン", "社長さんの想いと、組織の仕組み。両方だよね！"], ["あなた", "与件文に、ちゃんと書いてある。"]],
    post: [["B:c1", "……よかろう。この会社の未来、そなたに託す。"], ["長老", "おお、役所に灯りがともったぞ！"], ["シン", "街がひとまわり大きくなったね！"]] },
  c2: { n: "市場の塔の主", c: "#b5523b", k: "bat", pre: [["B:c2", "客の心をつかめぬ者は、ここで終わりよ。"], ["シン", "だれに、何を、どうやって。だよね！"]], post: [["B:c2", "……その提案、買った！"], ["商人", "市場ににぎわいがもどってきたよ！"]] },
  c3: { n: "工程の塔の主", c: "#8f949e", k: "slime", pre: [["B:c3", "納期は待ってくれんぞ！"], ["シン", "生産計画と現場の改善、両方でいこう！"]], post: [["B:c3", "……ふむ、この工場はもう大丈夫だ。"], ["大工", "工房の槌の音、聞こえるかい？"]] },
  c4: { n: "財宝の塔の主", c: "#c9a26b", k: "ghost", pre: [["B:c4", "その計算、1円でも狂えば命取りじゃ。"], ["シン", "電卓の準備はいい？ 落ち着いていこう！"]], post: [["B:c4", "見事な計算じゃ……。宝はそなたのものよ。"], ["町長", "銀行が建つぞ！ 街の未来は明るい！"]] }};

// 章の物語（5〜8行・明るい冒険＋少し熱い）
const STORY = {
  prologue: [["シン", "……あ、目がさめた？ はじめまして！ ぼくはシン。見習いのドラゴンだよ。"], ["シン", "ここは中小企業の国。たくさんの会社と、がんばる人たちが暮らしているんだ。"], ["シン", "でもいま、国じゅうが「経営の悩み」の霧につつまれてる……。"], ["シン", "霧を晴らせるのは、知識の力を持つ「中小企業診断士」だけなんだって。"], ["あなた", "……それなら、わたしが目指す。"], ["シン", "そうこなくっちゃ！ いっしょに合格の城まで行こう！"]],
  ch1: [["シン", "見て！ ここが1次の大陸。7つのダンジョンに、それぞれボスがいるよ。"], ["シン", "どこから行ってもいいんだ。得意な場所から攻めるのも作戦だよ。"], ["シン", "7体のボスをぜんぶ倒すと、北の「1次試験の門」がひらく。"], ["あなた", "1日1問でも、前に進めばいいんだよね。"], ["シン", "そのとおり！ ぼくも、きみといっしょに大きくなるからね！"]],
  ch2: [["シン", "門をこえた……！ ここが2次の大陸だよ。"], ["シン", "4つの塔には、本当に困っている会社の話が眠ってる。"], ["シン", "知識を組み合わせて、会社を助ける力がためされるんだ。"], ["長老", "旅の方！ どうか塔の霧を晴らしてくだされ。街のみなが待っておる。"], ["あなた", "まかせて。かならず助ける。"], ["シン", "塔を攻略するたびに、きみの街も大きくなるよ。いこう！"]],
  fin: [["シン", "ついに来たね……合格の城。"], ["シン", "ここでは、これまでのぜんぶの科目から問題が出る。"], ["シン", "でも大丈夫。きみが毎日つみ重ねてきたこと、ぼくはぜんぶ見てたよ。"], ["町長", "街のみんなも、外で応援しておりますぞ！"], ["あなた", "シン、ありがとう。最後までいっしょに行こう。"], ["シン", "うん！ 合格の城の門、ひらけーっ！"]]};
// 街の人の声（街の発展に合わせて変わる・頼みごと）
const TOWN_TALK = [
  [["長老", "まだテントばかりで、夜は冷えるのう……。"], ["長老", "事例の塔を攻略してくれたら、家が建てられるんじゃが。"]],
  [["子ども", "小屋ができたよ！ ありがとう！"], ["子ども", "次は市場がほしいなあ。市場の塔、たのんだよ！"]],
  [["商人", "木の家が建って、旅の商人も来るようになりましたわ。"], ["商人", "工房の塔が静かになれば、道具も仕入れられるんですが……。"]],
  [["大工", "石の館だ！ こんな立派な仕事、腕が鳴ったぜ。"], ["大工", "財宝の塔のお宝で、もっとでかい建物を建てようや！"]],
  [["パン屋", "城館ですって！ 近くの村からも人が引っ越してきたのよ。"], ["パン屋", "焼きたてのパン、冒険のおともにどうぞ！"]],
  [["町長", "黄金の殿堂……！ この街は国いちばんになりました。"], ["町長", "あなたこそ、この国の診断士ですな！"]]];
window.bossSequence = id => { const b = BOSS[id]; movie(`<div class="mv-bg boss"></div><div class="warn">⚠ WARNING ⚠</div>`, 1800, () => talk(b.pre, () => movie(`<div class="mv-bg boss"></div><div class="mv-mon">${mon(b.c, 14, b.k)}</div><div class="mv-box"><span class="pix" style="color:var(--hp)">${b.n}</span> があらわれた！<br><span class="muted">10問中8問正解で勝利（モック：バトルは省略）</span></div>`, 2600, () => movie(`<div class="mv-bg win"></div><div class="victory">VICTORY!</div>`, 2000, () => talk(b.post))))); };

// ---- ワールドマップ ----
const PLACE = { fin: "黄金の鉱山", eco: "平原の風車村", mgt: "城下町", ops: "工房の谷", law: "白亜の神殿", it: "水晶の洞窟", sme: "霧の港町", c1: "組織の塔", c2: "市場の塔", c3: "工程の塔", c4: "財宝の塔" };
window.vWorld = function () {
  const all = [...S1, ...S2], done1 = S1.every(s => M[s.id] >= 100), done2 = S2.every(s => M[s.id] >= 100), Wd = window.WORLD;
  const cleared = {}; all.forEach(s => cleared[s.id] = M[s.id] >= 100);
  const at = id => { const p = Wd.px(id); return `left:${p.x / Wd.W * 100}%;top:${p.y / Wd.H * 100}%`; };
  const nodes = all.map(s => `<button class="wnode" data-subj="${s.id}" style="${at(s.id)}" aria-label="${PLACE[s.id]}（${s.n}）"><span class="whit"></span><span class="wl">${PLACE[s.id]}<b>${s.n.replace("・経済政策", "").replace("経営・政策", "")} ${M[s.id]}%</b></span></button>`).join("");
  const hp = Wd.px("start");
  return `
 <section class="win" style="margin-bottom:12px"><div class="row" style="justify-content:space-between"><span class="pix" style="font-size:15px">合格の城まで</span><span class="pix" style="color:var(--gold);font-size:20px">1次まで244日</span></div>
  <div class="muted">全科目の習熟 ${avg()}%　・　好きな場所から挑戦できます</div></section>
 <div class="world">${Wd.svg({ cleared, gateOpen: done1, castleOpen: done2 })}${nodes}
  <button class="wnode gate" style="${at("gate")}"><span class="whit"></span><span class="wl">1次試験の門<b>${done1 ? "挑戦できる" : "🔒 7体のボスで解放"}</b></span></button>
  <button class="wnode castle" style="${at("castle")}"><span class="whit" style="width:96px;height:96px"></span><span class="wl">合格の城（ラスボス）<b>${done2 ? "挑戦できる" : "🔒 全ボスで解放"}</b></span></button>
  <div class="wshin" style="left:${(hp.x + 30) / Wd.W * 100}%;top:${(hp.y - 4) / Wd.H * 100}%">${window.P2.hero(0.9)}${shinSvg(1.3)}</div></div>
 <section class="win" style="margin-top:12px"><h2 style="margin-top:0">モックで見る</h2>
  <div class="muted">物語（章のはじまりで1回だけ流れます）</div>
  <div class="chips" style="margin:6px 0 10px">${[["prologue", "序章"], ["ch1", "第1章"], ["ch2", "第2章"], ["fin", "終章"]].map(([k, l]) => `<button class="chip" data-story="${k}">${l}</button>`).join("")}</div>
  <div class="muted">ボス戦の演出（戦う前と倒した後に会話）</div>
  <div class="chips" style="margin-top:6px">${Object.keys(BOSS).map(k => `<button class="chip" data-boss="${k}">${BOSS[k].n}</button>`).join("")}</div></section>`;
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
window.vHomeP2 = function () { return `<section class="win"><div class="row" style="gap:12px"><div style="flex:none">${shinSvg(6)}</div><div><div class="pix" style="color:var(--mp)">シン（${SHIN_NAME[shinStage()]}）</div><div style="font-size:13px">今日も1問からいこう！ 連続23日、すごいよ！</div><button class="btn sm" id="tutStart" style="margin-top:6px">チュートリアルを試す（モック）</button></div></div><div class="muted" style="margin-top:6px">シンは全科目の習熟度で育ちます：たまご→幼竜（1%〜）→若竜（40%〜）→成竜（80%〜）</div><div class="row" style="justify-content:space-around;margin-top:6px">${[0, 1, 2, 3].map(s => `<div style="text-align:center">${shinSvg(3, s)}<div class="muted">${SHIN_NAME[s]}</div></div>`).join("")}</div></section>` + homeP2().replace(/(<svg viewBox="0 0 120 60"[\s\S]*?<\/svg>)/, `$1<button class="btn ghost sm" id="townTalk" style="margin-top:8px">街の人と話す（街の発展で会話が変わる）</button>`); };
const prevBind = window.bindExtra;
window.bindExtra = function () {
  prevBind && prevBind();
  document.querySelectorAll(".wnode[data-subj]").forEach(b => b.onclick = () => { window.P2.setSubj(b.dataset.subj); worldMode = false; window.rerender(); scrollTo(0, 0); });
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
setTimeout(() => talk(STORY.prologue), 400);

const css = document.createElement("style");
css.textContent = `
.world{position:relative;border:3px solid var(--line);border-radius:6px;overflow:hidden}
.wnode{position:absolute;transform:translate(-50%,calc(-100% + 22px));background:none;border:0;cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:2px;color:var(--ink);padding:0}
.whit{display:block;width:56px;height:56px}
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
