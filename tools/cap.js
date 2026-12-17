// ストア用の生画面を撮る（途中まで進めたセーブデータ入り）。
// 使い方: NODE_PATH=$(npm root -g) node tools/cap.js <倍率 3> '<操作JSON>' <接頭辞>   → tools/out/<接頭辞>_<名前>.png
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const A = path.join(__dirname, '../app/assets');
const OUT = process.env.OUT || path.join(__dirname, 'out');
fs.mkdirSync(OUT, { recursive: true });
const subs = ['fin','eco','mgt','ops','law','it','sme','c1','c2','c3','c4'];
const pct = {fin:62,eco:45,mgt:38,ops:30,law:22,it:16,sme:12,c1:14,c2:9,c3:6,c4:11};
const today = new Date(); const dk = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const ago = n => { const d = new Date(today); d.setDate(d.getDate()-n); return dk(d); };
const stats = {}, md = {}, sw = new Set(), log = {};
const qByWord = {};
for (const s of subs) {
  const qs = JSON.parse(fs.readFileSync(`${A}/questions/${s}.json`));
  qs.forEach((q, i) => {
    const r = (i * 37 + 11) % 100; // 論点にばらけるように
    if (r < pct[s]) { stats[q.id] = [3, 3]; md[q.id] = [ago(9), ago(4)]; }
    else if (r < pct[s] + 15) { stats[q.id] = [2, 1]; }
  });
  for (const w of JSON.parse(fs.readFileSync(`${A}/words/${s}.json`))) if (w.q.some(id => stats[id])) sw.add(w.id);
}
for (let i = 0; i < 12; i++) log[ago(i)] = { fin: 25 + (i*7)%30, eco: 15 + (i*5)%20, mgt: i%3 ? 20 : 0, c4: i%2 ? 15 : 0 };
const save = { onb: true, ver: 2, exA: true, tut: true, ex: [], target: 2, lv: 18, exp: 120, gold: 2350, streak: 12, last: new Date().toISOString(),
  tc: 640, stats, md, sw: [...sw], log, boss: ['fin'], badges: ['st3','st7','c100'], ss: ['prologue','ch1','v2intro'], today: dk(today), tC: 14,
  m: [12,9,6,0,0,0,0,0,0,0,0], rev: [], past: (() => { const p = {}; const m = ['o','o','o','t','x','o','o','x','o','o','t','o','o','o','x','o','o','o','t','o']; for (const y of ['R6','R5']) for (let i = 1; i <= 20; i++) p[`fin|${y}|${i}`] = m[(i + (y === 'R5' ? 3 : 0)) % 20]; return p; })() };
(async () => {
  const [dsf, actJ, pre] = process.argv.slice(2);
  const b = await chromium.launch();
  const pg = await b.newPage({ viewport: { width: 440, height: 956 }, deviceScaleFactor: +dsf });
  await pg.addInitScript(() => { let x = 777; Math.random = () => { x = (x * 1103515245 + 12345) % 2147483648; return x / 2147483648; }; });
  pg.on('pageerror', e => console.log('ERR', e.message));
  await pg.goto('http://localhost:8765/?slowfx=0');
  await pg.evaluate(s => { localStorage.clear(); localStorage.setItem('flutter.save_v1', JSON.stringify(JSON.stringify(s))); }, save);
  await pg.reload(); await pg.waitForTimeout(4500);
  let n = 0;
  for (const a of JSON.parse(actJ)) {
    if (a[0] === 'c') { await pg.mouse.click(a[1], a[2]); await pg.waitForTimeout(a[3] || 1000); }
    else if (a[0] === 'w') await pg.waitForTimeout(a[1]);
    else if (a[0] === 't') { await pg.keyboard.type(a[1]); await pg.waitForTimeout(1200); }
    else if (a[0] === 'scroll') { await pg.mouse.move(220, 450); await pg.mouse.wheel(0, a[1]); await pg.waitForTimeout(900); }
    else if (a[0] === 's') await pg.screenshot({ path: `${OUT}/${pre}_${a[1]}.png` });
  }
  await b.close();
})();
