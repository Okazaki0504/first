// v2.0 フェーズ④（収集）のモック：単語帳（図鑑式・カード・比較表）と実績バッジ60個
{
const $ = s => document.querySelector(s);
const SUBJ = { fin: "財務・会計", eco: "経済学", mgt: "企業経営理論", ops: "運営管理", law: "経営法務", it: "経営情報システム", sme: "中小企業経営・政策" };
// ---- 単語（例。本実装は1,100語） ----
// t:用語 y:読み m:意味 rel:比較表 {cols:[...], rows:[[項目, 値...]]} got:登録済み
const WORDS = [
  { s: "it", tp: "ハードウェア", t: "DRAM", y: "ディーラム", got: true, m: "コンデンサに電荷をためて記憶する半導体メモリ。電荷が少しずつ抜けるため、定期的な書き直し（リフレッシュ）が必要。安くて大容量なので主記憶装置に使われる。",
    rel: { cols: ["DRAM", "SRAM"], rows: [["記憶のしくみ", "コンデンサ", "フリップフロップ回路"], ["リフレッシュ", "必要", "不要"], ["速さ", "遅い", "速い"], ["容量あたりの値段", "安い", "高い"], ["主な用途", "主記憶", "キャッシュメモリ"]] } },
  { s: "it", tp: "ハードウェア", t: "SRAM", y: "エスラム", got: false, m: "フリップフロップ回路で記憶する半導体メモリ。リフレッシュが不要で高速だが、高価で大容量化しにくい。キャッシュメモリに使われる。",
    rel: { cols: ["SRAM", "DRAM"], rows: [["記憶のしくみ", "フリップフロップ回路", "コンデンサ"], ["リフレッシュ", "不要", "必要"], ["速さ", "速い", "遅い"], ["主な用途", "キャッシュメモリ", "主記憶"]] } },
  { s: "it", tp: "ハードウェア", t: "RAID1", y: "レイドワン", got: true, m: "2台以上のディスクに同じデータを書き込む方式（ミラーリング）。1台が壊れてもデータが残る。使える容量は全体の半分。",
    rel: { cols: ["RAID1", "RAID0"], rows: [["方式", "ミラーリング", "ストライピング"], ["故障への強さ", "1台の故障まで耐える", "1台でも壊れると失う"], ["使える容量", "全体の半分", "全体"], ["ねらい", "信頼性", "速さ"]] } },
  { s: "fin", tp: "経営分析", t: "流動比率", y: "りゅうどうひりつ", got: true, m: "流動資産 ÷ 流動負債 × 100（％）。1年以内に払う負債を、1年以内に現金化できる資産でどれだけまかなえるか（短期の支払能力）を見る。",
    rel: { cols: ["流動比率", "当座比率"], rows: [["計算式", "流動資産÷流動負債", "当座資産÷流動負債"], ["棚卸資産", "分子に含む", "分子に含まない"], ["見るもの", "短期の支払能力", "より厳しい、すぐの支払能力"]] } },
  { s: "fin", tp: "経営分析", t: "当座比率", y: "とうざひりつ", got: false, m: "当座資産 ÷ 流動負債 × 100（％）。現金・預金や売掛金など、すぐに現金化できる資産だけで支払能力を見る。",
    rel: { cols: ["当座比率", "流動比率"], rows: [["計算式", "当座資産÷流動負債", "流動資産÷流動負債"], ["棚卸資産", "分子に含まない", "分子に含む"]] } },
  { s: "eco", tp: "弾力性", t: "需要の価格弾力性", y: "じゅようのかかくだんりょくせい", got: true, m: "価格が1％変わったとき、需要量が何％変わるか。値（絶対値）が1より大きいと「弾力的」で、値下げで売上が増えやすい。",
    rel: { cols: ["価格弾力性", "所得弾力性"], rows: [["何の変化に反応するか", "価格", "所得"], ["値が大きいとき", "価格に敏感（弾力的）", "ぜいたく品（奢侈品）"], ["値がマイナスのとき", "（ふつうは絶対値で見る）", "劣等財"]] } },
  { s: "law", tp: "会社の種類", t: "合同会社", y: "ごうどうがいしゃ", got: true, m: "出資者（社員）全員が有限責任で、原則として出資者自身が経営する会社。設立の手続きが簡単で、決算公告の義務がない。",
    rel: { cols: ["合同会社", "株式会社"], rows: [["出資者の責任", "有限責任", "有限責任"], ["出資者の呼び名", "社員", "株主"], ["所有と経営", "原則一致", "原則分離"], ["決算公告", "不要", "必要"]] } },
  { s: "ops", tp: "工場レイアウト", t: "SLP", y: "エスエルピー", got: true, m: "システマティック・レイアウト・プランニング。P-Q分析から始めて、物の流れと関連性を順に分析し、工場のレイアウト案をつくる手法。",
    rel: { cols: ["SLP", "P-Q分析"], rows: [["何をするか", "レイアウト計画の手順全体", "製品（P）と生産量（Q）で製品を分類"], ["位置づけ", "手法の全体", "SLPの最初のステップ"]] } },
  { s: "mgt", tp: "経営戦略", t: "クロスSWOT分析", y: "くろすすうぉっとぶんせき", got: false, m: "SWOT分析で整理した強み・弱みと機会・脅威を掛け合わせ、取るべき戦略の案を出す方法。",
    rel: { cols: ["クロスSWOT", "SWOT分析"], rows: [["何をするか", "4つを掛け合わせて戦略案を出す", "強み・弱み・機会・脅威を整理する"], ["順番", "SWOTのあと", "先に行う"]] } },
  { s: "sme", tp: "中小企業の定義", t: "小規模企業者", y: "しょうきぼきぎょうしゃ", got: true, m: "中小企業基本法で、従業員が製造業その他は20人以下、商業（卸売・小売）・サービス業は5人以下の事業者。",
    rel: { cols: ["業種", "中小企業者", "小規模企業者"], rows: [["製造業その他", "資本金3億円以下 または 300人以下", "20人以下"], ["卸売業", "1億円以下 または 100人以下", "5人以下"], ["小売業", "5千万円以下 または 50人以下", "5人以下"], ["サービス業", "5千万円以下 または 100人以下", "5人以下"]], head: true } }];
const EX = window.P2.EX, TOTAL_ALL = 1100, GOT_ALL = 486, SGOT = { fin: 71, eco: 52, mgt: 48, ops: 39, law: 33, it: 45, sme: 28 };
const NO = {}; { const seen = {}; WORDS.forEach((w, i) => { const k = Object.keys(SUBJ).indexOf(w.s); seen[w.s] = (seen[w.s] || 0) + 1; NO[i] = String(k * 100 + 12 + seen[w.s] * 7).padStart(4, "0"); }); }
const TOTAL = () => TOTAL_ALL - 100 * EX.size, GOT = () => GOT_ALL - [...EX].reduce((a, k) => a + SGOT[k], 0);
let wq = "", ws = "all", card = null, known = {};
const relTable = rel => { const cols = rel.head ? rel.cols : ["", ...rel.cols];
  return `<table class="cmp"><tr>${cols.map(c => `<th>${c}</th>`).join("")}</tr>${rel.rows.map(row => `<tr>${row.map((c, i) => i ? `<td>${c}</td>` : `<th>${c}</th>`).join("")}</tr>`).join("")}</table>`; };
function wordsView() {
  if (EX.has(ws)) ws = "all";
  const list = WORDS.filter(w => !EX.has(w.s) && (ws === "all" || w.s === ws) && (!wq || (w.t + w.y + w.m).includes(wq)));
  const byTopic = {}; list.forEach(w => (byTopic[SUBJ[w.s] + "｜" + w.tp] = byTopic[SUBJ[w.s] + "｜" + w.tp] || []).push(w));
  return `
 <section class="win" style="margin-bottom:12px"><div class="row" style="justify-content:space-between"><span class="pix" style="font-size:15px">登録した用語</span><span class="pix" style="color:var(--gold);font-size:20px">${GOT()} / ${TOTAL()}</span></div>
  <div class="bar mp" style="margin-top:4px"><i style="width:${GOT() / TOTAL() * 100}%"></i></div><div class="muted" style="margin-top:4px">バトルでその用語の問題を解くと登録されます。未登録（？？？）もタップすれば読めます。</div>
  <button class="btn" id="cardStart" style="margin-top:8px">カードで覚える（登録済み・まだの用語から）</button></section>
 <input id="wq" class="search" type="search" placeholder="用語をさがす（例：DRAM）" value="${wq}">
 <div class="chips" style="margin:8px 0 10px"><button class="chip" data-ws="all" aria-pressed="${ws === "all"}">すべて</button></div><div class="zgrid">${Object.entries(SUBJ).filter(([k]) => !EX.has(k)).map(([k, n]) => `<button class="zc" data-ws="${k}" aria-pressed="${ws === k}"><b>${n}</b><span class="pix">${SGOT[k]}<small>/100</small></span><div class="bar mp"><i style="width:${SGOT[k]}%"></i></div></button>`).join("")}</div>
 ${Object.entries(byTopic).map(([k, ws2]) => `<section class="win wgroup"><h2>${k.split("｜")[1]}<span class="muted">　${k.split("｜")[0]}</span></h2>${ws2.map(w => `<button class="wrow ${w.got ? "" : "unk"}" data-word="${WORDS.indexOf(w)}"><b><span class="no">No.${NO[WORDS.indexOf(w)]}</span>${w.got || wq ? w.t : "？？？"}</b><span>${w.got || wq ? w.m.slice(0, 34) + "…" : "まだ出会っていない用語（タップで読める）"}</span>${known[WORDS.indexOf(w)] ? `<i class="ok">覚えた</i>` : ""}</button>`).join("")}</section>`).join("") || `<div class="soon">見つかりませんでした</div>`}
 <p class="muted">モックは各科目の例だけ。本実装では科目→論点ごとに1,100語が並びます。</p>`;
}
function wordSheet(i) {
  const w = WORDS[i], o = document.createElement("div"); o.className = "sheet";
  o.innerHTML = `<div class="sheet-in win"><div class="row" style="justify-content:space-between"><span class="muted">${SUBJ[w.s]} ／ ${w.tp}</span><button class="btn ghost sm" id="shClose">とじる</button></div>
   <h2 style="margin:6px 0 0;font-size:22px">${w.t}</h2><div class="muted">${w.y}${w.got ? "" : "　・まだバトルで出会っていない用語"}</div>
   <p style="line-height:1.8">${w.m}</p><div class="pix" style="color:var(--mp);font-size:13px;margin-bottom:4px">関連用語とのちがい</div>${relTable(w.rel)}</div>`;
  document.body.appendChild(o); o.onclick = e => { if (e.target === o || e.target.id === "shClose") o.remove(); };
}
function cardView() {
  const w = WORDS[card.list[card.i]], o = $(".cardov") || document.body.appendChild(Object.assign(document.createElement("div"), { className: "cardov" }));
  o.innerHTML = `<div class="cardtop"><span class="pix">${card.i + 1} / ${card.list.length}</span><button class="btn ghost sm" id="cardEnd">おわる</button></div>
   <div class="fcard ${card.flip ? "flip" : ""}" id="fcard">${card.flip ? `<div class="muted">${w.t}</div><p style="line-height:1.7;margin:6px 0">${w.m}</p>${relTable(w.rel)}` : `<div class="muted">${SUBJ[w.s]}</div><div style="font-size:30px;font-weight:800;margin:18px 0 6px">${w.t}</div><div class="muted">${w.y}</div><div class="pix" style="margin-top:30px;color:var(--mp)">タップでうらがえす</div>`}</div>
   ${card.flip ? `<div style="display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:12px"><button class="btn ghost" id="cNo">まだ</button><button class="btn" id="cYes">覚えた</button></div>` : ""}`;
  $("#fcard").onclick = () => { card.flip = !card.flip; cardView(); };
  $("#cardEnd").onclick = () => { o.remove(); card = null; window.rerender(); };
  const next = ok => { if (ok) known[card.list[card.i]] = true; card.i++; card.flip = false; if (card.i >= card.list.length) { o.remove(); card = null; window.rerender(); toast(null, "カード10枚おわり！ よくがんばったね", "シン"); } else cardView(); };
  if (card.flip) { $("#cNo").onclick = () => next(false); $("#cYes").onclick = () => next(true); }
}

// ---- 実績バッジ（60個） ----
// [カテゴリ, 名前, ランク(b/s/g), 条件, 現在値, 目標値, 飾り(金のみ)]  隠れバッジは h:true
const P = { streak: 23, hours: 42, correct: 812, words: GOT_ALL };
const BADGES = [
  ["継続", "はじめの一歩", "b", "3日連続で修行", P.streak, 3], ["継続", "一週間の旅", "b", "7日連続", P.streak, 7], ["継続", "二週間の旅", "s", "14日連続", P.streak, 14], ["継続", "ひと月の冒険", "s", "30日連続", P.streak, 30],
  ["継続", "不屈の冒険者", "g", "60日連続", P.streak, 60, "街に「不屈の像」"], ["継続", "百日の伝説", "g", "100日連続", P.streak, 100, "シンに「伝説のスカーフ」"], ["継続", "二百日の英雄", "g", "200日連続", P.streak, 200, "拠点の旗が金色に"],
  ["学習時間", "見習いの修行", "b", "合計10時間", P.hours, 10], ["学習時間", "修行の日々", "b", "合計30時間", P.hours, 30], ["学習時間", "鍛錬の証", "s", "合計50時間", P.hours, 50], ["学習時間", "百時間の壁", "s", "合計100時間", P.hours, 100],
  ["学習時間", "修行の達人", "g", "合計200時間", P.hours, 200, "街に「修行の塔」"], ["学習時間", "時の賢者", "g", "合計300時間", P.hours, 300, "シンに「賢者の首飾り」"],
  ["正解数", "百問斬り", "b", "合計100問正解", P.correct, 100], ["正解数", "三百問斬り", "b", "合計300問正解", P.correct, 300], ["正解数", "五百問斬り", "s", "合計500問正解", P.correct, 500], ["正解数", "千問斬り", "s", "合計1,000問正解", P.correct, 1000],
  ["正解数", "二千問の剣豪", "g", "合計2,000問正解", P.correct, 2000, "剣に金の飾り"], ["正解数", "三千問の剣聖", "g", "合計3,000問正解", P.correct, 3000, "街に「剣聖の門」"],
  ...[["fin", "鉱山の主"], ["eco", "平原の主"], ["mgt", "城下町の主"], ["ops", "工房の主"], ["law", "神殿の主"], ["it", "洞窟の主"], ["sme", "港の主"]].map(([k, n]) => ["科目の習熟", n, "s", `${SUBJ[k]}を習熟100%`, window.P2.M[k], 100]),
  ...[["c1", "組織の塔"], ["c2", "市場の塔"], ["c3", "工程の塔"], ["c4", "財宝の塔"]].map(([k, n]) => ["科目の習熟", n + "の主", "s", `事例${"ⅠⅡⅢⅣ"[+k[1] - 1]}を習熟100%`, window.P2.M[k], 100]),
  ["科目の習熟", "1次の覇者", "g", "1次7科目すべて習熟100%", 0, 7, "主人公に「1次の冠」"], ["科目の習熟", "診断士の器", "g", "全11科目すべて習熟100%", 0, 11, "街に「黄金の診断所」"],
  ["ボス", "はじめての勝利", "b", "ボスを1体たおす", 1, 1], ["ボス", "完全勝利", "s", "ボスに10問全問正解で勝つ", 0, 1], ["ボス", "四つの塔", "s", "2次の塔のボスを4体たおす", 0, 4],
  ["ボス", "門をひらく者", "g", "1次試験の門をこえる", 0, 1, "ワールドマップの門が金色に"], ["ボス", "合格の城の主", "g", "合格の城のボスをたおす", 0, 1, "シンに「王者の角飾り」"],
  ["単語帳", "ことばの収集家", "b", "100語を登録", P.words, 100], ["単語帳", "ことばの探検家", "b", "300語を登録", P.words, 300], ["単語帳", "ことばの学者", "s", "500語を登録", P.words, 500], ["単語帳", "ことばの賢者", "s", "800語を登録", P.words, 800],
  ["単語帳", "生きた辞書", "g", "1,100語すべて登録", P.words, 1100, "街に「大図書館」"], ["単語帳", "カード使い", "b", "カードで100語「覚えた」", 37, 100],
  ["生活", "早起きの冒険者", "b", "朝5〜7時に修行", 1, 1], ["生活", "朝の常連", "s", "朝の修行を10回", 4, 10], ["生活", "週末の戦士", "b", "土日の両方で修行", 1, 1],
  ["バトル", "会心の一撃", "b", "はじめて会心の一撃を出す", 1, 1], ["バトル", "十連撃", "s", "10問連続正解", 10, 10], ["バトル", "三十連撃", "g", "30問連続正解", 14, 30, "剣が光る"], ["バトル", "自力の勇者", "s", "ヒントなしで1日20問正解", 12, 20],
  ["苦手克服", "やり直しの勇気", "b", "間違えた問題を50問解き直す", 31, 50], ["苦手克服", "苦手を力に", "s", "間違えた問題を30問習熟させる", 9, 30],
  ["シンの成長", "ちいさな相棒", "b", "シンが幼竜になる", 1, 1], ["シンの成長", "たのもしい相棒", "s", "シンが若竜になる", 0, 1], ["シンの成長", "竜と人の絆", "g", "シンが成竜になる", 0, 1, "シンが炎の翼に"],
  ...["深夜の賢者", "はじまりの朝", "幸運の一問", "静かな夜明け", "伝説の再会"].map(n => ["隠れ", n, "s", "？？？", 0, 1, null, true])];
const GOLD_BY = { b: 50, s: 150, g: 500 }, RN = { b: "銅", s: "銀", g: "金" };
const medal = (rk, got, hid, px = 3) => { const c = !got ? (hid ? "#3a4170" : "#4a5080") : { b: "#c47a3a", s: "#b9c8dc", g: "#f2c14e" }[rk], d = !got ? "#2a3060" : { b: "#8b5a2b", s: "#7f8ea5", g: "#c99a2a" }[rk];
  return `<svg viewBox="0 0 14 16" width="${14 * px}" height="${16 * px}" shape-rendering="crispEdges" aria-hidden="true"><rect x="3" y="0" width="3" height="5" fill="${got ? "#ff6b6b" : "#3a4170"}"/><rect x="8" y="0" width="3" height="5" fill="${got ? "#5ec8f2" : "#3a4170"}"/>
   <rect x="3" y="5" width="8" height="1" fill="#141a33"/><rect x="2" y="6" width="10" height="9" fill="#141a33"/><rect x="1" y="7" width="12" height="7" fill="#141a33"/><rect x="3" y="6" width="8" height="9" fill="${c}"/><rect x="2" y="7" width="10" height="7" fill="${c}"/><rect x="9" y="8" width="2" height="5" fill="${d}"/>
   ${hid && !got ? `<rect x="6" y="8" width="2" height="1" fill="#a7add0"/><rect x="7" y="9" width="1" height="2" fill="#a7add0"/><rect x="6" y="12" width="1" height="1" fill="#a7add0"/>` : `<rect x="6" y="8" width="2" height="4" fill="${got ? "#fff8" : "#5a6090"}"/><rect x="5" y="9" width="4" height="2" fill="${got ? "#fff8" : "#5a6090"}"/>`}</svg>`; };
let bcat = "すべて";
function badgesView() {
  const n1 = [...EX].filter(k => SUBJ[k]).length;
  const BL = BADGES.filter(b => !(b[0] === "科目の習熟" && [...EX].some(k => b[3].startsWith(SUBJ[k]))) && !(b[1] === "1次の覇者" && n1 === 7))
    .map(b => b[1] === "1次の覇者" && n1 ? [b[0], b[1], b[2], `1次の残り${7 - n1}科目すべて習熟100%（免除をのぞく）`, b[4], 7 - n1, b[6]] : b[1] === "診断士の器" && n1 ? [b[0], b[1], b[2], `免除をのぞく全${11 - n1}科目を習熟100%`, b[4], 11 - n1, b[6]] : b);
  const got = BL.filter(b => b[4] >= b[5]), cats = ["すべて", ...new Set(BL.map(b => b[0]))];
  const list = BL.filter(b => bcat === "すべて" || b[0] === bcat);
  const cnt = rk => got.filter(b => b[2] === rk).length;
  return `<section class="win"><h2>実績バッジ ${got.length} / ${BL.length}</h2>${n1 ? `<div class="muted" style="margin:-4px 0 6px">免除科目の習熟バッジは一覧から外しています</div>` : ""}
  <div class="row" style="gap:14px;margin-bottom:8px">${["g", "s", "b"].map(rk => `<span class="row" style="gap:4px">${medal(rk, true, false, 1.4)}<b>${RN[rk]} ${cnt(rk)}</b></span>`).join("")}<span class="muted">GOLD 銅${GOLD_BY.b}・銀${GOLD_BY.s}・金${GOLD_BY.g}</span></div>
  <div class="chips" style="margin-bottom:8px">${cats.map(c => `<button class="chip" data-bcat="${c}" aria-pressed="${bcat === c}">${c}</button>`).join("")}</div>
  <div class="bgrid">${list.map(b => { const ok = b[4] >= b[5], hid = b[7] && !ok, rest = b[5] - b[4];
    return `<div class="bcell ${ok ? "got" : ""}">${medal(b[2], ok, b[7])}<div class="bn">${hid ? "？？？" : b[1]}</div><div class="bc">${hid ? "条件はひみつ" : b[3]}</div>
     ${ok ? `<div class="bok">${RN[b[2]]}・取得</div>` : hid ? "" : `<div class="bar mp"><i style="width:${Math.min(100, b[4] / b[5] * 100)}%"></i></div><div class="bc">あと${rest.toLocaleString()}${/日/.test(b[3]) ? "日" : /時間/.test(b[3]) ? "時間" : /語/.test(b[3]) ? "語" : /問/.test(b[3]) ? "問" : /体/.test(b[3]) ? "体" : /回/.test(b[3]) ? "回" : ""}</div>`}
     ${b[6] && !hid ? `<div class="bdeco">飾り：${b[6]}</div>` : ""}</div>`; }).join("")}</div>
  <button class="btn ghost" id="toastDemo" style="margin-top:10px">取得の通知を試す</button></section>`;
}
// 取得の通知（どのランクも小さく・2.5秒で消える）
function toast(rk, text, who) {
  const t = document.createElement("div"); t.className = "toast";
  t.innerHTML = `${rk ? medal(rk, true, false, 1.8) : window.shinSvg(2.2)}<div>${text}${rk ? `<div class="muted">GOLD +${GOLD_BY[rk]}</div>` : ""}</div>`;
  document.body.appendChild(t); setTimeout(() => t.classList.add("out"), 2300); setTimeout(() => t.remove(), 2700);
}

// ---- 画面のつなぎ込み ----
window.vBookP4 = () => { const h = vBook(); return window.getSub() === "words" ? h.replace(/<div class="soon">[\s\S]*?<\/div>/, wordsView()) : h; };
window.vLogP4 = () => vLog().replace(/<section class="win"><h2>実績バッジ[\s\S]*?<\/section>/, badgesView());
const prevBind = window.bindExtra;
window.bindExtra = function () {
  prevBind && prevBind();
  const q = $("#wq"); if (q) q.oninput = () => { wq = q.value.trim(); window.rerender(); const n = $("#wq"); n.focus(); n.setSelectionRange(n.value.length, n.value.length); };
  document.querySelectorAll("[data-ws]").forEach(b => b.onclick = () => { ws = b.dataset.ws; window.rerender(); });
  document.querySelectorAll("[data-word]").forEach(b => b.onclick = () => wordSheet(+b.dataset.word));
  const cs = $("#cardStart"); if (cs) cs.onclick = () => { card = { list: WORDS.map((w, i) => i).filter(i => WORDS[i].got && !known[i] && !EX.has(WORDS[i].s)), i: 0, flip: false }; if (card.list.length) cardView(); };
  document.querySelectorAll("[data-bcat]").forEach(b => b.onclick = () => { bcat = b.dataset.bcat; window.rerender(); });
  const td = $("#toastDemo"); if (td) td.onclick = () => toast("s", "銀バッジ「ひと月の冒険」を手に入れた！");
};
const css = document.createElement("style");
css.textContent = `
.search{width:100%;box-sizing:border-box;padding:10px 12px;border-radius:6px;border:3px solid var(--line);background:var(--panel2);color:var(--ink);font:15px inherit}
.wgroup{margin-bottom:10px}.wgroup h2{font-size:15px}
.wrow{display:grid;grid-template-columns:1fr auto;gap:2px 8px;width:100%;text-align:left;background:none;border:0;border-top:1px dashed var(--line);padding:8px 2px;color:var(--ink);cursor:pointer}
.wrow b{font-size:15px}.wrow span{grid-column:1;font-size:12px;color:var(--muted)}.wrow .ok{grid-row:1/3;grid-column:2;align-self:center;font:11px var(--px);color:var(--night);background:var(--gold);padding:2px 6px;border-radius:4px;font-style:normal}
.no{font:11px var(--px);color:var(--gold);margin-right:8px}.zgrid{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-bottom:10px}.zc{background:var(--panel2);border:2px solid var(--line);border-radius:6px;color:var(--ink);padding:6px 8px;text-align:left;cursor:pointer;display:grid;grid-template-columns:1fr auto;align-items:center;gap:2px 6px}.zc[aria-pressed=true]{border-color:var(--gold)}.zc b{font-size:12px}.zc span{color:var(--gold);font-size:16px}.zc small{font-size:10px;color:var(--muted)}.zc .bar{grid-column:1/3;height:5px}
.wrow.unk b{color:var(--muted);letter-spacing:2px}
.cmp{width:100%;border-collapse:collapse;font-size:12px}.cmp th,.cmp td{border:1px solid var(--line);padding:5px 6px;text-align:left;vertical-align:top}.cmp tr:first-child th{background:#2a3466;color:var(--gold)}.cmp th{background:#1d2450;font-weight:700}
.sheet{position:fixed;inset:0;z-index:25;background:#0c1024cc;display:flex;align-items:flex-end;justify-content:center}
.sheet-in{width:100%;max-width:440px;max-height:85vh;overflow:auto;border-radius:12px 12px 0 0;padding-bottom:calc(env(safe-area-inset-bottom,0px) + 16px)}
.cardov{position:fixed;inset:0;z-index:25;background:radial-gradient(circle at 50% 30%,#2a3466,#0c1024 75%);padding:calc(env(safe-area-inset-top,0px) + 14px) 16px 16px;box-sizing:border-box;overflow:auto}
.cardtop{display:flex;justify-content:space-between;align-items:center;max-width:420px;margin:0 auto 12px}
.fcard{max-width:420px;margin:0 auto;min-height:300px;background:var(--panel);border:3px solid var(--gold);border-radius:10px;padding:16px;box-sizing:border-box;text-align:center;cursor:pointer;animation:fl .25s}
.fcard.flip{text-align:left;border-color:var(--mp)}@keyframes fl{from{transform:rotateY(80deg)}}
.cardov .btn{max-width:420px}
.bgrid{display:grid;grid-template-columns:repeat(3,1fr);gap:6px}
.bcell{background:var(--panel2);border:2px solid var(--line);border-radius:6px;padding:6px 4px;text-align:center;display:flex;flex-direction:column;align-items:center;gap:2px;opacity:.85}
.bcell.got{opacity:1;border-color:var(--gold)}.bn{font-size:12px;font-weight:800;line-height:1.3}.bc{font-size:10px;color:var(--muted);line-height:1.3}.bok{font:10px var(--px);color:var(--gold)}
.bcell .bar{width:90%;height:5px}.bdeco{font-size:10px;color:#ffe39a;line-height:1.3}
.toast{position:fixed;left:50%;top:calc(env(safe-area-inset-top,0px) + 10px);transform:translateX(-50%);z-index:40;display:flex;gap:10px;align-items:center;background:var(--panel);border:2px solid var(--gold);border-radius:8px;padding:8px 12px;font-size:13px;box-shadow:0 6px 20px #0008;animation:tin .3s;width:max-content;max-width:calc(100vw - 32px)}
.toast.out{opacity:0;transition:opacity .4s}@keyframes tin{from{transform:translate(-50%,-30px);opacity:0}}`;
document.head.appendChild(css);
window.rerender();
}
